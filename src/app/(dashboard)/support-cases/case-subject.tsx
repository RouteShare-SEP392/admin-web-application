"use client";

import { useQuery } from "@apollo/client/react";
import Link from "next/link";
import { ErrorState } from "@/components/ui/misc";
import { ACCOUNT_CONDUCT, CONDUCT_ROLE_LABEL, type ConductRole } from "@/lib/account-conduct";
import { cn, formatDate } from "@/lib/utils";

const FULL = 12;
const RECENT = 3;

/** Người còn lại trong lượt đặt: điểm tháng này và các quyết định đã có. Không phải kết luận về vụ việc. */
export function CaseSubject({ userId, name, role }: { userId: string; name: string; role: ConductRole }) {
  const query = useQuery(ACCOUNT_CONDUCT, { variables: { userId, role, page: 1 }, fetchPolicy: "network-only" });
  const ledger = query.loading || query.error ? undefined : query.data?.adminAccountConduct;
  const deductions = ledger?.items.filter(({ delta }) => delta < 0) ?? [];
  return (
    <section className="space-y-3 rounded-2xl border border-line bg-white p-5 text-sm" aria-label="Người được phản ánh">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-base font-semibold">Người được phản ánh</h3>
        <Link href={`/users/${encodeURIComponent(userId)}`} className="font-medium text-brand-700 underline underline-offset-4">Mở hồ sơ người dùng</Link>
      </div>
      <p><strong>{name}</strong> · {CONDUCT_ROLE_LABEL[role]}</p>
      {query.loading ? <p role="status">Đang tải điểm tuân thủ…</p> : null}
      {query.error ? <ErrorState error={query.error} onRetry={() => void query.refetch().catch(() => undefined)} /> : null}
      {ledger ? (
        <>
          <div>
            <p>Điểm tuân thủ tháng này: <strong>{ledger.balance}/{FULL}</strong></p>
            <div aria-hidden className="mt-2 flex gap-1">
              {Array.from({ length: FULL }, (_, index) => (
                <span key={index} className={cn("h-2 flex-1 rounded-full", index < ledger.balance ? "bg-brand-600" : "bg-gray-200")} />
              ))}
            </div>
          </div>
          {deductions.length ? (
            <ul className="space-y-1">
              {deductions.slice(0, RECENT).map((decision) => (
                <li key={decision.id}>
                  {formatDate(decision.createdAt)} · {decision.title} · trừ {-decision.delta} điểm{decision.reversedBy ? " (đã đảo)" : ""}
                </li>
              ))}
              {deductions.length > RECENT || ledger.hasMore ? <li className="text-muted">Còn quyết định cũ hơn trong hồ sơ người dùng.</li> : null}
            </ul>
          ) : (
            <p className="text-muted">{ledger.hasMore ? "Xem các quyết định cũ hơn trong hồ sơ người dùng." : "Chưa từng bị trừ điểm ở vai trò này."}</p>
          )}
        </>
      ) : null}
    </section>
  );
}
