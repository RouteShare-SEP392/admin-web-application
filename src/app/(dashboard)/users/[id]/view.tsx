"use client";

import { useQuery } from "@apollo/client/react";
import { ArrowLeft, Mail, Phone, Star, UserRound } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useState, type ReactNode } from "react";
import { AccountConductHistory } from "@/components/account-conduct-history";
import { AccountLockPanel } from "@/components/account-lock-panel";
import { Badge, StatusBadge, UserStatusBadge } from "@/components/ui/badge";
import {
  Avatar,
  Card,
  CardHeader,
  ErrorState,
  Fact,
  MockBadge,
  TableSkeleton,
} from "@/components/ui/misc";
import { USER_DETAIL } from "@/lib/graphql";
import {
  DRIVER_DOCUMENT_TYPE,
  GENDER,
  USER_ROLE,
  VEHICLE_TYPE,
  VERIFICATION_STATUS,
} from "@/lib/labels";
import { isExistingApiMocked } from "@/lib/mock-mode";
import { cn, formatDate, formatDateTime, formatNumber } from "@/lib/utils";

type Tab = "overview" | "driver" | "conduct";

const TABS: { value: Tab; label: string }[] = [
  { value: "overview", label: "Tổng quan" },
  { value: "driver", label: "Hồ sơ tài xế" },
  { value: "conduct", label: "Vi phạm" },
];

export function UserDetailView() {
  const { id } = useParams<{ id: string }>();
  const { data, loading, error, refetch } = useQuery(USER_DETAIL, { variables: { id } });
  const [tab, setTab] = useState<Tab>("overview");
  const reloadUser = useCallback(() => void refetch().catch(() => undefined), [refetch]);

  const user = data?.adminUser;

  if (!user) {
    return (
      <>
        <BackLink />
        <Card>
          {loading ? <TableSkeleton /> : <ErrorState error={error} onRetry={() => refetch()} />}
        </Card>
      </>
    );
  }

  const profile = user.driverProfile;
  const isAdmin = user.role === "ADMIN";
  const tabs = TABS.filter((item) => item.value !== "driver" || Boolean(profile));
  const activeTab = tabs.some((item) => item.value === tab) ? tab : "overview";

  return (
    <>
      <BackLink />

      <Card className="mb-6 p-6">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="flex min-w-0 items-center gap-4">
            <Avatar name={user.fullName} src={user.avatarUrl} size="lg" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-semibold tracking-tight">{user.fullName}</h1>
                <UserStatusBadge status={user.status} />
                {isAdmin ? <Badge tone="active">{USER_ROLE.ADMIN}</Badge> : null}
                {isExistingApiMocked() ? <MockBadge /> : null}
              </div>
              <p className="mt-1 text-sm text-muted">Tham gia {formatDate(user.createdAt)}</p>
            </div>
          </div>
        </div>
        <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 border-t border-line pt-4 text-sm text-muted">
          <span className="inline-flex items-center gap-2 break-all">
            <Mail className="size-4 shrink-0" aria-hidden />
            {user.email ?? "Chưa có email"}
          </span>
          <span className="inline-flex items-center gap-2">
            <Phone className="size-4 shrink-0" aria-hidden />
            {user.phone ?? "Chưa có số điện thoại"}
          </span>
          <span className="inline-flex items-center gap-2">
            <UserRound className="size-4 shrink-0" aria-hidden />
            {USER_ROLE[user.role]}
          </span>
        </div>
      </Card>

      {isAdmin ? null : (
        <AccountLockPanel key={id} userId={id} userStatus={user.status} onStatusChange={reloadUser} />
      )}

      <dl className="mb-6 grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-3">
        <Stat label="Chuyến làm tài xế" value={formatNumber(user.totalRidesAsDriver)} />
        <Stat
          label="Đánh giá khi là tài xế"
          value={profile ? <ReviewSummary rating={user.ratingAsDriver} count={user.reviewCountAsDriver} /> : "—"}
        />
        <Stat
          label="Đánh giá khi là hành khách"
          value={<ReviewSummary rating={user.ratingAsPassenger} count={user.reviewCountAsPassenger} />}
        />
      </dl>

      <div role="tablist" aria-label="Nội dung hồ sơ" className="mb-6 flex gap-1 overflow-x-auto border-b border-line">
        {tabs.map((item) => {
          const selected = item.value === activeTab;
          return (
            <button
              key={item.value}
              role="tab"
              id={`tab-${item.value}`}
              aria-selected={selected}
              aria-controls={`panel-${item.value}`}
              onClick={() => setTab(item.value)}
              className={cn(
                "-mb-px border-b-2 px-4 py-3 text-sm font-medium whitespace-nowrap transition-colors",
                selected ? "border-brand-700 text-brand-900" : "border-transparent text-muted hover:text-ink",
              )}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {activeTab === "overview" ? (
        <div role="tabpanel" id="panel-overview" aria-labelledby="tab-overview" className="grid items-start gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader title="Thông tin tài khoản" />
            <dl className="divide-y divide-line px-5 py-2">
              <Fact label="Email">{user.email ?? "—"}</Fact>
              <Fact label="Số điện thoại">
                {user.phone ?? "—"}
                {user.phone ? (
                  <span className="ml-2 font-normal text-muted">
                    ({user.isPhoneVerified ? "đã xác thực" : "chưa xác thực"})
                  </span>
                ) : null}
              </Fact>
              <Fact label="Ngày sinh">{formatDate(user.dateOfBirth)}</Fact>
              <Fact label="Giới tính">{user.gender ? GENDER[user.gender] : "—"}</Fact>
              <Fact label="Vai trò">{USER_ROLE[user.role]}</Fact>
            </dl>
          </Card>

          <Card>
            <CardHeader title="Xác minh và cập nhật" />
            <dl className="divide-y divide-line px-5 py-2">
              <Fact label="Số điện thoại">
                {user.phone ? (user.isPhoneVerified ? "Đã xác thực" : "Chưa xác thực") : "Chưa có số"}
              </Fact>
              <Fact label="Căn cước công dân">
                {profile ? <StatusBadge meta={identityCardStatus(profile.verifications)} /> : "Không áp dụng (chưa đăng ký tài xế)"}
              </Fact>
              <Fact label="Cập nhật lần cuối">{formatDateTime(user.updatedAt)}</Fact>
            </dl>
          </Card>
        </div>
      ) : null}

      {activeTab === "driver" && profile ? (
        <div role="tabpanel" id="panel-driver" aria-labelledby="tab-driver" className="grid items-start gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader
              title="Hồ sơ tài xế"
              action={<StatusBadge meta={VERIFICATION_STATUS[profile.verificationStatus]} />}
            />
            <dl className="divide-y divide-line px-5 py-2">
              <Fact label="Kinh nghiệm lái xe">{profile.experienceYears} năm</Fact>
              <Fact label="Số lần bỏ chuyến">{profile.noShowStrikeCount}</Fact>
              <Fact label="Duyệt lúc">{formatDateTime(profile.verifiedAt)}</Fact>
              <Fact label="Tạm khoá đến">{formatDateTime(profile.suspendedUntil)}</Fact>
              {profile.rejectionReason ? <Fact label="Lý do từ chối">{profile.rejectionReason}</Fact> : null}
            </dl>
          </Card>

          <Card>
            <CardHeader title="Giấy tờ" description="Gom theo loại. Bấm để xem từng bản đã nộp." />
            <div className="p-5">
              {profile.verifications?.length ? (
                <DocumentGroups docs={profile.verifications} />
              ) : (
                <p className="text-sm text-muted">Chưa nộp giấy tờ.</p>
              )}
            </div>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader title="Phương tiện" />
            <div className="p-5">
              {profile.vehicles?.length ? (
                <ul className="grid gap-3 md:grid-cols-2">
                  {profile.vehicles.map((vehicle) => (
                    <li key={vehicle.id} className="flex items-center justify-between gap-3 rounded-xl border border-line px-4 py-3 text-sm">
                      <span className="min-w-0">
                        <span className="block font-medium">{vehicle.make} {vehicle.model}</span>
                        <span className="block text-xs text-muted">
                          {vehicle.plateNumber} · {VEHICLE_TYPE[vehicle.vehicleType]}
                        </span>
                      </span>
                      <StatusBadge meta={VERIFICATION_STATUS[vehicle.verificationStatus]} />
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted">Chưa đăng ký xe.</p>
              )}
            </div>
          </Card>
        </div>
      ) : null}

      {activeTab === "conduct" && !isAdmin ? (
        <div role="tabpanel" id="panel-conduct" aria-labelledby="tab-conduct">
          <AccountConductHistory key={id} userId={id} hasDriverProfile={Boolean(profile)} />
        </div>
      ) : null}
    </>
  );
}

type DocItem = { id: string; type: string; licenseClass?: string | null; status: string };

/** Trạng thái CCCD: ưu tiên bản đã duyệt, rồi chờ duyệt, rồi từ chối. */
function identityCardStatus(docs: DocItem[] | null | undefined) {
  const cards = (docs ?? []).filter((doc) => doc.type === "IDENTITY_CARD");
  const pick = (status: string) => cards.some((doc) => doc.status === status);
  const status = pick("APPROVED") ? "APPROVED" : pick("PENDING") ? "PENDING" : pick("REJECTED") ? "REJECTED" : "NOT_SUBMITTED";
  return VERIFICATION_STATUS[status as keyof typeof VERIFICATION_STATUS];
}

function DocumentGroups({ docs }: { docs: DocItem[] }) {
  const groups = new Map<string, typeof docs>();
  for (const doc of docs) {
    const key = `${doc.type}|${doc.licenseClass ?? ""}`;
    groups.set(key, [...(groups.get(key) ?? []), doc]);
  }
  return (
    <ul className="space-y-2">
      {[...groups.entries()].map(([key, items]) => {
        const [type, licenseClass] = key.split("|");
        const label = `${DRIVER_DOCUMENT_TYPE[type as keyof typeof DRIVER_DOCUMENT_TYPE] ?? type}${licenseClass ? ` hạng ${licenseClass}` : ""}`;
        const counts = new Map<string, number>();
        for (const item of items) counts.set(item.status, (counts.get(item.status) ?? 0) + 1);
        const summary = [...counts.entries()].map(([status, count]) => `${count} ${(VERIFICATION_STATUS[status as keyof typeof VERIFICATION_STATUS]?.label ?? status).toLowerCase()}`).join(" · ");
        return (
          <li key={key} className="rounded-xl border border-line px-4 py-3 text-sm">
            {items.length === 1 ? (
              <div className="flex items-center justify-between gap-3">
                <span>{label}</span>
                <StatusBadge meta={VERIFICATION_STATUS[items[0].status as keyof typeof VERIFICATION_STATUS]} />
              </div>
            ) : (
              <details>
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3">
                  <span>
                    {label} <span className="text-xs text-muted">· {items.length} bản</span>
                  </span>
                  <span className="text-xs text-muted">{summary}</span>
                </summary>
                <ul className="mt-3 space-y-2 border-t border-line pt-3">
                  {items.map((item, index) => (
                    <li key={item.id} className="flex items-center justify-between gap-3 text-muted">
                      <span>Bản {index + 1}</span>
                      <StatusBadge meta={VERIFICATION_STATUS[item.status as keyof typeof VERIFICATION_STATUS]} />
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="bg-white px-5 py-4">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-2 text-2xl font-semibold tabular-nums">{value}</dd>
    </div>
  );
}

function BackLink() {
  return (
    <Link
      href="/users"
      className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-brand-700"
    >
      <ArrowLeft className="size-4" aria-hidden />
      Người dùng
    </Link>
  );
}

function ReviewSummary({ rating, count }: { rating: number; count: number }) {
  if (count === 0) return <span className="text-base font-medium text-muted">Chưa có đánh giá</span>;
  return (
    <span className="inline-flex items-baseline gap-2 tabular-nums">
      <span className="inline-flex items-center gap-1 text-2xl">
        <Star className="size-4 translate-y-[-2px] fill-amber-400 text-amber-400" aria-hidden />
        {rating.toFixed(2)}
      </span>
      <span className="text-sm font-normal text-muted">{formatNumber(count)} đánh giá</span>
    </span>
  );
}
