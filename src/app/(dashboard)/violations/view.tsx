"use client";
import { useQuery } from "@apollo/client/react";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, PageHeader, TableSkeleton } from "@/components/ui/misc";
import { CONDUCT_CATALOG, CONDUCT_ROLE_LABEL, type ConductRole } from "@/lib/account-conduct";
import { RuleEditor } from "./rule-editor";
import { ConductDecisions } from "./decisions";
import { ConductRuleList } from "./conduct-rule-list";

export function ViolationsView() {
  const tripId = useSearchParams().get("tripId") ?? "";
  const bookingId = useSearchParams().get("bookingId") ?? "";
  const [tab, setTab] = useState("decisions");
  return <>
    <PageHeader title="Phản ánh và điểm tuân thủ" description="Quản lý cả tài xế và hành khách. Phản ánh chưa phải kết luận vi phạm." />
    <div className="mb-5 flex flex-wrap gap-3">
      {[["decisions", "Xử lý vi phạm"], ["rules", "Quy tắc và mức trừ"]].map(([value, label]) => (
        <Button key={value} aria-pressed={tab === value} variant={tab === value ? "primary" : "secondary"} onClick={() => setTab(value)}>{label}</Button>
      ))}
    </div>
    {tab === "decisions" ? (
      <div className="space-y-5">
        <ConductDecisions key={`${tripId}:${bookingId}`} initialTripId={tripId} referenceBookingId={bookingId} />
        <ConductRuleList />
      </div>
    ) : <Rules />}
  </>;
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
