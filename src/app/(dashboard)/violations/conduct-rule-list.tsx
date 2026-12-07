import { useQuery } from "@apollo/client/react";
import { Card, EmptyState, ErrorState, TableSkeleton } from "@/components/ui/misc";
import { CONDUCT_CATALOG, CONDUCT_ROLE_LABEL } from "@/lib/account-conduct";

export function ConductRuleList() {
  const catalog = useQuery(CONDUCT_CATALOG, { fetchPolicy: "network-only" });
  const topics = catalog.data?.adminConductCatalog ?? [];

  return (
    <section aria-labelledby="conduct-rule-list-title" className="space-y-3">
      <h2 id="conduct-rule-list-title" className="text-lg font-semibold">Danh mục vi phạm đang áp dụng</h2>
      {catalog.loading ? <TableSkeleton /> : catalog.error ? (
        <ErrorState error={catalog.error} onRetry={() => void catalog.refetch().catch(() => {})} />
      ) : !topics.length ? <EmptyState title="Chưa có vi phạm đang áp dụng" /> : (
        <div className="grid items-start gap-4 xl:grid-cols-2">
          {topics.map(({ id, label, rules }) => (
            <Card key={id} className="p-4">
              <h3 className="font-semibold">{label}</h3>
              <ul className="mt-2 divide-y divide-line">
                {rules.map(({ code, role, title, points }) => (
                  <li key={code} className="flex items-start justify-between gap-3 py-3 text-sm">
                    <div className="min-w-0">
                      <p className="break-words font-medium">{title}</p>
                      <p className="mt-1 text-xs text-muted">{code} · {CONDUCT_ROLE_LABEL[role]}</p>
                    </div>
                    <span className="shrink-0 rounded-lg bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-800">−{points} điểm</span>
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}
