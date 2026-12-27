"use client";

import { useQuery } from "@apollo/client/react";
import { ArrowUpRight, Eye, Search, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Avatar } from "@/components/ui/misc";
import { UserQuickView } from "@/components/user-quick-view";
import { Button } from "@/components/ui/button";
import { StatusBadge, UserStatusBadge } from "@/components/ui/badge";
import { Input, Select } from "@/components/ui/field";
import { Card, EmptyState, ErrorState, PageHeader, TableSkeleton } from "@/components/ui/misc";
import { Pagination, Table, Td, Th, Tr } from "@/components/ui/table";
import { USERS } from "@/lib/graphql";
import { USER_ROLE, VERIFICATION_STATUS } from "@/lib/labels";
import { isProposedApiMocked } from "@/lib/mock-mode";
import type { UserRole, UserStatus } from "@/lib/types";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { formatDate, formatNumber } from "@/lib/utils";

const PAGE_SIZE = 10;

export function UsersView() {
  const [search, setSearch] = useState("");
  const [role, setRole] = useState<UserRole | "">("");
  const [status, setStatus] = useState<UserStatus | "">("");
  const [page, setPage] = useState(1);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const debouncedSearch = useDebouncedValue(search.trim());

  const { data, loading, error, refetch } = useQuery(USERS, {
    variables: {
      input: {
        page,
        pageSize: PAGE_SIZE,
        search: debouncedSearch || undefined,
        role: role || undefined,
        status: status || undefined,
      },
    },
  });
  const result = error ? undefined : data?.adminUsers;
  const waitingForSearch = search.trim() !== debouncedSearch;
  const hasFilter = Boolean(search.trim() || role || status);

  function clearFilters() {
    setSearch("");
    setRole("");
    setStatus("");
    setPage(1);
  }

  return (
    <>
      <PageHeader
        title="Người dùng"
        description="Tra cứu hành khách, tài xế và quản trị viên. Bấm vào tên để mở hồ sơ đầy đủ."
        mocked={isProposedApiMocked()}
      />

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 border-b border-line p-4">
          <div className="relative min-w-0 basis-full sm:basis-72 sm:flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle" aria-hidden />
            <Input
              type="search"
              aria-label="Tìm người dùng"
              placeholder="Tìm theo họ tên, email hoặc số điện thoại"
              className="pl-9"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />
          </div>
          <Select
            aria-label="Vai trò"
            value={role}
            onChange={(event) => {
              setRole(event.target.value as UserRole | "");
              setPage(1);
            }}
          >
            <option value="">Tất cả vai trò</option>
            <option value="USER">{USER_ROLE.USER}</option>
            <option value="ADMIN">{USER_ROLE.ADMIN}</option>
          </Select>
          <Select
            aria-label="Trạng thái tài khoản"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as UserStatus | "");
              setPage(1);
            }}
          >
            <option value="">Tất cả trạng thái</option>
            <option value="ACTIVE">Đang hoạt động</option>
            <option value="SUSPENDED">Bị khoá</option>
            <option value="DEACTIVATED">Đã vô hiệu</option>
          </Select>
          {hasFilter ? (
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              <X className="size-4" aria-hidden />
              Xoá bộ lọc
            </Button>
          ) : null}
          {result ? (
            <p className="ml-auto text-sm text-muted tabular-nums" role="status">
              {formatNumber(result.total)} người dùng
            </p>
          ) : null}
        </div>

        {waitingForSearch || (!result && loading) ? (
          <TableSkeleton />
        ) : !result ? (
          <ErrorState error={error} onRetry={() => refetch()} />
        ) : result.items.length === 0 ? (
          <EmptyState
            title="Không có người dùng phù hợp"
            description="Thử đổi từ khoá hoặc bỏ bớt bộ lọc."
            action={hasFilter ? <Button variant="secondary" onClick={clearFilters}>Xoá bộ lọc</Button> : undefined}
          />
        ) : (
          <>
            <Table aria-label="Danh sách người dùng">
              <thead>
                <tr>
                  <Th>Người dùng</Th>
                  <Th>Vai trò</Th>
                  <Th>Trạng thái</Th>
                  <Th>Xét duyệt tài xế</Th>
                  <Th>Tham gia</Th>
                  <Th className="text-right"><span className="sr-only">Thao tác</span></Th>
                </tr>
              </thead>
              <tbody>
                {result.items.map((user) => (
                  <Tr key={user.id}>
                    <Td>
                      <div className="flex min-w-0 items-center gap-3">
                        <Avatar name={user.fullName} src={user.avatarUrl} />
                        <div className="min-w-0">
                          <Link href={`/users/${user.id}`} className="block truncate font-medium hover:text-brand-700 hover:underline">
                            {user.fullName}
                          </Link>
                          <p className="truncate text-xs text-muted">{user.email ?? user.phone ?? "Chưa có liên hệ"}</p>
                        </div>
                      </div>
                    </Td>
                    <Td className="text-muted">{USER_ROLE[user.role]}</Td>
                    <Td>
                      <UserStatusBadge status={user.status} />
                    </Td>
                    <Td>
                      {user.driverProfile ? (
                        <StatusBadge meta={VERIFICATION_STATUS[user.driverProfile.verificationStatus]} />
                      ) : (
                        <span className="text-sm text-subtle">Chưa đăng ký</span>
                      )}
                    </Td>
                    <Td className="text-muted tabular-nums">{formatDate(user.createdAt)}</Td>
                    <Td>
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setPreviewId(user.id)}
                          aria-label={`Xem nhanh ${user.fullName}`}
                        >
                          <Eye className="size-4" aria-hidden />
                        </Button>
                        <Link
                          href={`/users/${user.id}`}
                          aria-label={`Mở hồ sơ ${user.fullName}`}
                          className="inline-flex h-8 items-center gap-1 rounded-xl px-3 text-sm font-medium text-brand-700 hover:bg-brand-50"
                        >
                          Hồ sơ
                          <ArrowUpRight className="size-3.5" aria-hidden />
                        </Link>
                      </div>
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
            <Pagination
              page={result.page}
              pageSize={result.pageSize}
              total={result.total}
              onPageChange={setPage}
            />
          </>
        )}
      </Card>
      {previewId ? <UserQuickView key={previewId} id={previewId} onClose={() => setPreviewId(null)} /> : null}
    </>
  );
}
