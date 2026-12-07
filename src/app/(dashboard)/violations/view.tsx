"use client";
import { gql, type TypedDocumentNode } from "@apollo/client";
import { useQuery } from "@apollo/client/react";
import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, EmptyState, ErrorState, PageHeader, TableSkeleton } from "@/components/ui/misc";
import { CONDUCT_CATALOG, CONDUCT_ROLE_LABEL, type ConductRole } from "@/lib/account-conduct";
import { formatDateTime } from "@/lib/utils";
import { RuleEditor } from "./rule-editor";
import { ConductDecisions } from "./decisions";

interface RecordItem { id: string; driverId: string; driverName: string; tripId: string; violationType: string; penaltyAction: string; affectedPassengersCount: number; penaltyUntil?: string | null; isForgiven: boolean; forgivenReason?: string | null; createdAt: string }
const HISTORY: TypedDocumentNode<{ adminConductHistory: { items: RecordItem[]; total: number } }, { page: number }> = gql`query AdminConductHistory($page: Int!) {
  adminConductHistory(page: $page) { total items { id driverId driverName tripId violationType penaltyAction affectedPassengersCount penaltyUntil isForgiven forgivenReason createdAt } }
}`;
const ACTIONS: Record<string, string> = { NONE: "Không áp dụng hạn chế", WARNING_SENT: "Đã cảnh cáo", SUSPENDED_24H: "Ngừng đăng chuyến 24 giờ", SUSPENDED_72H: "Ngừng đăng chuyến 72 giờ", REVOKED_DRIVER_LICENSE: "Thu hồi quyền tài xế, cần xét duyệt lại" };

export function ViolationsView() {
  const tripId = useSearchParams().get("tripId") ?? "";
  const bookingId = useSearchParams().get("bookingId") ?? "";
  const [tab, setTab] = useState("decisions");
  return <>
    <PageHeader title="Phản ánh và điểm tuân thủ" description="Quản lý cả tài xế và hành khách. Phản ánh chưa phải kết luận vi phạm." />
    <div className="mb-5 flex flex-wrap gap-3">{[["decisions", "Xử lý vi phạm"], ["history", "Lịch sử cơ chế cũ"], ["rules", "Quy tắc và mức trừ"]].map(([value, label]) => <Button key={value} aria-pressed={tab === value} variant={tab === value ? "primary" : "secondary"} onClick={() => setTab(value)}>{label}</Button>)}</div>
    {tab === "decisions" ? <ConductDecisions key={`${tripId}:${bookingId}`} initialTripId={tripId} referenceBookingId={bookingId} /> : tab === "history" ? <History /> : <Rules />}
  </>;
}
function History() {
  const [page, setPage] = useState(1);
  const query = useQuery(HISTORY, { variables: { page }, fetchPolicy: "network-only" });
  if (query.loading) return <TableSkeleton />;
  if (query.error) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  const result = query.data?.adminConductHistory;
  return <div className="space-y-4"><Card className="p-5 text-sm">Đây là lịch sử vi phạm tài xế theo cơ chế cũ. Các bản ghi này không tự chuyển thành quyết định trừ điểm trong sổ điểm theo vai trò.</Card>
    {!result?.items.length ? <Card><EmptyState title="Không có bản ghi" /></Card> : result.items.map((item) => <Card key={item.id} className="space-y-2 p-5 text-sm"><div className="flex flex-wrap justify-between gap-3"><Link className="font-semibold text-brand-700" href={`/users/${item.driverId}`}>{item.driverName}</Link><span>{formatDateTime(item.createdAt)}</span></div><p>{item.violationType === "NO_SHOW_WITH_PASSENGERS" ? "Không khởi hành khi có khách đã được xác nhận" : item.violationType === "EXPIRED_WITHOUT_PASSENGERS" ? "Chuyến hết hạn không có khách — không phạt" : "Loại chưa nhận diện"}</p><p>{ACTIONS[item.penaltyAction] ?? "Biện pháp chưa nhận diện"}{item.penaltyUntil ? ` · Đến ${formatDateTime(item.penaltyUntil)}` : ""}</p><p>Số khách được ghi nhận ảnh hưởng: {item.affectedPassengersCount}</p><p>{item.isForgiven ? `Đã được miễn xử lý: ${item.forgivenReason ?? "Chưa có lý do"}` : "Chưa có quyết định miễn xử lý"}</p><Link className="text-brand-700" href={`/trips/${item.tripId}`}>Xem chuyến liên quan</Link></Card>)}
    <div className="flex items-center gap-3"><Button variant="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Trước</Button><span>Trang {page} · {result?.total ?? 0} bản ghi</span><Button variant="secondary" disabled={!result || page * 20 >= result.total} onClick={() => setPage(page + 1)}>Sau</Button></div></div>;
}
function Rules() {
  const [roleFilter, setRoleFilter] = useState<ConductRole | "ALL">("ALL");
  const catalog = useQuery(CONDUCT_CATALOG, { variables: { includeInactive: true }, fetchPolicy: "network-only" });
  if (catalog.loading) return <TableSkeleton />;
  if (catalog.error) return <ErrorState error={catalog.error} onRetry={() => void catalog.refetch().catch(() => {})} />;
  const topics = catalog.data?.adminConductCatalog ?? [];
  if (!topics.length) return <EmptyState title="Chưa có danh mục vi phạm" />;
  const roleLabel = roleFilter === "ALL" ? "Tất cả" : CONDUCT_ROLE_LABEL[roleFilter];
  return <div className="grid items-start gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
    <aside className="space-y-5">
      <div className="rounded-2xl bg-brand-900 p-5 text-white">
        <p className="text-xs text-brand-200">Điểm đầu tháng theo vai trò</p>
        <p className="mt-3 text-5xl font-semibold">12<span className="ml-2 text-sm font-normal text-brand-200">điểm</span></p>
        <p className="mt-4 text-xs leading-6 text-brand-100">Hết điểm tài xế: chặn đăng chuyến mới. Hết điểm hành khách: chặn đặt chỗ mới.</p>
      </div>
      <nav className="flex flex-wrap gap-2 lg:flex-col" aria-label="Vai trò áp dụng">
        {(["ALL", "PASSENGER", "DRIVER"] as const).map((role) => <Button key={role} variant={roleFilter === role ? "primary" : "secondary"} aria-pressed={roleFilter === role} onClick={() => setRoleFilter(role)}>{role === "ALL" ? "Tất cả" : CONDUCT_ROLE_LABEL[role]}</Button>)}
      </nav>
    </aside>
    <section className="space-y-3">
      <h2 className="mb-5 text-lg font-semibold">Quy tắc · {roleLabel}</h2>
      <RuleEditor topics={topics} refresh={catalog.refetch} />
      {topics.map(({ id, label, rules: topicRules }) => {
        const rules = topicRules.filter(({ role }) => roleFilter === "ALL" || role === roleFilter || role === "BOTH");
        if (!rules.length) return null;
        return <section key={id} className="space-y-2">
          <h3 className="pt-3 font-semibold">{label}</h3>
          {rules.map((rule) => <details key={rule.code} className="overflow-hidden rounded-xl border border-line bg-white">
            <summary className="flex cursor-pointer items-center gap-3 p-4">
              <span className="font-mono text-xs text-muted">{rule.code}</span>
              <span className="flex-1 text-sm font-medium">{!rule.active && "Đã ngừng · "}{rule.title}<span className="block text-xs font-normal text-muted">{CONDUCT_ROLE_LABEL[rule.role]}</span></span>
              <span className="rounded-lg bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800">−{rule.points} điểm</span>
            </summary>
            <p className="border-t border-line px-5 py-4 text-sm leading-6 text-muted">{rule.guidance}</p>
          <RuleEditor topics={topics} current={rule} topicId={id} refresh={catalog.refetch} />
          </details>)}
        </section>;
      })}
      <p className="pt-3 text-xs leading-6 text-muted">Chỉ xử lý sau khi xác minh. Không nhân mức trừ theo số phản ánh; không phạt trùng hoặc tự đặt lại điểm.</p>
    </section>
  </div>;
}
