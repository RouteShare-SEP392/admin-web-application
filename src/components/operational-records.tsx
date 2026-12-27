"use client";

import { gql, type TypedDocumentNode } from "@apollo/client";
import { useQuery } from "@apollo/client/react";
import { useState } from "react";
import { Button } from "./ui/button";
import { Input, Select } from "./ui/field";
import { Card, EmptyState, ErrorState, TableSkeleton } from "./ui/misc";
import { Pagination } from "./ui/table";
import { type OperationalRow, OperationalRecordLayouts } from "./operational-record-layouts";
import { useDebouncedValue } from "@/lib/use-debounced-value";

type RecordFilter = { status?: string; fromDate?: string; throughDate?: string };

const FILTERS: Record<string, [string, string][]> = {
  payments: [["RECEIVED", "Đã xác nhận thu"], ["UNCONFIRMED", "Chưa xác nhận thu"], ["NOT_REQUIRED", "Không yêu cầu thu"]],
  audit: [["DRIVER_VERIFICATION", "Xét duyệt tài xế"], ["VEHICLE_VERIFICATION", "Xét duyệt phương tiện"],
    ["SUPPORT_CASE", "Xử lý hỗ trợ"], ["CONDUCT_RULE", "Quy tắc tuân thủ"], ["CONVERSATION_REPORT", "Báo cáo hội thoại"], ["SYSTEM_SETTING", "Thay đổi cấu hình"], ["CONDUCT_DECISION", "Quyết định tuân thủ"], ["ACCOUNT_LOCK", "Khoá tài khoản"]],
  notifications: [["UNREAD", "Chưa đọc"], ["READ", "Đã đọc"]],
};

const QUERY: TypedDocumentNode<{
  adminOperationalRecords: { items: OperationalRow[]; total: number; page: number; pageSize: number }
}, { section: string; input: { page: number; pageSize: number; search?: string }; filter?: RecordFilter }> = gql`
  query AdminOperationalRecords($section: String!, $input: AdminPageInput, $filter: AdminOperationalFilter) {
    adminOperationalRecords(section: $section, input: $input, filter: $filter) {
      total page pageSize items { id reference subject status amount detail createdAt platformFee receiptAmount receiptAt receiptMethod tripId pushState pushUpdatedAt }
    }
  }
`;


export function OperationalRecords({ section }: { section: string }) {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [throughDate, setThroughDate] = useState("");
  const invalidDates = Boolean(fromDate && throughDate && fromDate > throughDate);
  const keyword = useDebouncedValue(search.trim());
  const query = useQuery(QUERY, {
    variables: {
      section,
      input: { page, pageSize: 20, search: keyword || undefined },
      filter: { status: status || undefined, fromDate: fromDate || undefined, throughDate: throughDate || undefined },
    },
    skip: invalidDates,
    fetchPolicy: "network-only",
  });
  const result = query.data?.adminOperationalRecords;
  return <Card className="mb-5">
    <div className="space-y-3 border-b border-line p-4">
      <Input type="search" maxLength={100} aria-label={section === "reviews" ? "Tìm đánh giá" : "Tìm bản ghi"}
        placeholder={section === "reviews" ? "Tìm người viết, mã đặt chỗ hoặc lời nhận xét…" : "Tìm mã tham chiếu, người dùng hoặc nội dung"}
        value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} />
      {FILTERS[section] ? (
        <div className="flex flex-wrap items-end gap-3">
          <Select aria-label={section === "audit" ? "Loại thao tác" : "Trạng thái"} value={status}
            onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
            <option value="">{section === "audit" ? "Tất cả thao tác" : "Tất cả trạng thái"}</option>
            {FILTERS[section].map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </Select>
          <label className="text-xs text-muted">Từ ngày<Input type="date" value={fromDate}
            onChange={(event) => { setFromDate(event.target.value); setPage(1); }} /></label>
          <label className="text-xs text-muted">Đến ngày<Input type="date" value={throughDate}
            onChange={(event) => { setThroughDate(event.target.value); setPage(1); }} /></label>
          {search || status || fromDate || throughDate ? <Button type="button" variant="ghost" onClick={() => {
            setSearch(""); setStatus(""); setFromDate(""); setThroughDate(""); setPage(1);
          }}>Xóa bộ lọc</Button> : null}
        </div>
      ) : null}
    </div>
    {invalidDates ? <p role="alert" className="p-4 text-sm text-red-700">Ngày kết thúc phải từ ngày bắt đầu trở đi.</p> :
      search.trim() !== keyword || (query.loading && !result) ? <TableSkeleton /> : query.error ? <ErrorState error={query.error} onRetry={() => void query.refetch()} /> : !result ? <EmptyState title="Chưa nhận được dữ liệu" /> : !result.items.length ? <EmptyState title="Không có bản ghi phù hợp" /> : <>
      <OperationalRecordLayouts section={section} rows={result.items} />
      <Pagination page={result.page} pageSize={result.pageSize} total={result.total} onPageChange={setPage} />
    </>}
  </Card>;
}
