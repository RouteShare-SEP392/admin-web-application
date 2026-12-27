"use client";

import { useQuery } from "@apollo/client/react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, ErrorState } from "@/components/ui/misc";
import { ACCOUNT_CONDUCT, type ConductRole } from "@/lib/account-conduct";
import { formatDateTime } from "@/lib/utils";

export function AccountConductHistory({ userId, hasDriverProfile }: { userId: string; hasDriverProfile: boolean }) {
  const [role, setRole] = useState<ConductRole>("PASSENGER");
  const [page, setPage] = useState(1);
  const query = useQuery(ACCOUNT_CONDUCT, { variables: { userId, role, page }, fetchPolicy: "network-only" });
  const ledger = query.loading || query.error ? undefined : query.data?.adminAccountConduct;

  return <section id="conduct-history" className="mb-6 scroll-mt-24" aria-label="Lịch sử vi phạm">
    <Card>
      <CardHeader title="Lịch sử vi phạm" description="Điểm được đặt lại về 12 vào đầu mỗi tháng (giờ Việt Nam). Các quyết định của tháng trước vẫn được giữ lại." />
      <div className="space-y-4 p-5">
        {hasDriverProfile ? <div className="flex flex-wrap gap-2" aria-label="Vai trò">
          {(["PASSENGER", "DRIVER"] as const).map((value) => <Button key={value} variant={role === value ? "primary" : "secondary"} aria-pressed={role === value} onClick={() => { setRole(value); setPage(1); }}>{value === "DRIVER" ? "Tài xế" : "Hành khách"}</Button>)}
        </div> : null}
        {query.loading ? <p role="status">Đang tải lịch sử…</p> : null}
        {query.error ? <ErrorState error={query.error} onRetry={() => void query.refetch().catch(() => {})} /> : null}
        {ledger ? <>
          <p>Điểm tháng này: <strong>{ledger.balance}/12</strong></p>
          {ledger.items.length === 0 ? <p className="text-sm text-muted">Chưa có quyết định ở vai trò này.</p> : null}
          {ledger.items.map((decision) => <article key={decision.id} className="space-y-2 rounded-lg border border-line p-4 text-sm">
            <p className="font-medium">{decision.topicLabel ?? "Chưa phân nhóm"} · {decision.code} · {decision.title}</p>
            <p>{decision.delta > 0 ? "Quyết định đảo" : `Quyết định trừ ${Math.abs(decision.delta)} điểm`}{decision.reversedBy ? " · Đã đảo quyết định" : ""}</p>
            <p className="whitespace-pre-wrap break-words">{decision.reason}</p>
            <p>{formatDateTime(decision.createdAt)} · <Link href={`/trips/${decision.tripId}`} className="text-brand-700 underline">Chuyến liên quan</Link></p>
          </article>)}
          {page > 1 || ledger.hasMore ? <div className="flex gap-2">
            <Button variant="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Trước</Button>
            <Button variant="secondary" disabled={!ledger.hasMore} onClick={() => setPage(page + 1)}>Sau</Button>
          </div> : null}
        </> : null}
      </div>
    </Card>
  </section>;
}
