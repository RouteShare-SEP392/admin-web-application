"use client";

import { useMutation, useQuery } from "@apollo/client/react";
import { Banknote, Car, ChevronRight, Clock3, IdCard, LifeBuoy, MessageSquareWarning, RefreshCw, Route, Wallet, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { StatusBadge } from "@/components/ui/badge";
import { Button, buttonClass } from "@/components/ui/button";
import { Card, EmptyState, ErrorState, PageHeader, TableSkeleton } from "@/components/ui/misc";
import { Pagination } from "@/components/ui/table";
import { useToast } from "@/components/ui/toast";
import { cn, errorMessage, formatCurrency, formatDateTime, formatNumber } from "@/lib/utils";
import { canClaim, CLAIM_CASE, CLAIM_REPORT, waitingTime, workHref, workTitle, WORK_KIND, WORK_LEVEL, WORK_QUEUE, WORK_REASON, type WorkItem, type WorkKind } from "@/lib/work-queue";

const ICONS: Record<WorkKind, LucideIcon> = {
  SUPPORT_CASE: LifeBuoy, CONVERSATION_REPORT: MessageSquareWarning, TRIP: Route, UNPAID_BOOKING: Banknote,
  WALLET: Wallet, DRIVER_DOCUMENT: IdCard, VEHICLE_DOCUMENT: Car,
};
const KINDS = Object.keys(WORK_KIND) as WorkKind[];
const REFRESH_MS = 60_000;

export function WorkQueue() {
  const [kind, setKind] = useState<WorkKind | null>(null);
  const [page, setPage] = useState(1);
  const { data, previousData, loading, error, refetch } = useQuery(WORK_QUEUE, {
    variables: { kind, page }, fetchPolicy: "network-only", pollInterval: REFRESH_MS,
  });
  const [claimCase, claimingCase] = useMutation(CLAIM_CASE);
  const [claimReport, claimingReport] = useMutation(CLAIM_REPORT);
  const [now, setNow] = useState(() => Date.now());
  const notify = useToast();
  const router = useRouter();
  const queue = data?.adminWorkQueue;
  const counts = (data ?? previousData)?.adminWorkQueue.counts ?? [];
  const all = counts.reduce((sum, count) => sum + count.total, 0);
  const urgent = counts.reduce((sum, count) => sum + count.urgent, 0);
  const claiming = claimingCase.loading || claimingReport.loading;

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), REFRESH_MS);
    return () => window.clearInterval(timer);
  }, []);

  // Việc cuối trang vừa xử lý xong thì lùi về trang còn việc.
  const lastPage = queue ? Math.max(Math.ceil(queue.total / queue.pageSize), 1) : page;
  if (!loading && !error && page > lastPage) setPage(lastPage);

  async function claim(item: WorkItem) {
    try {
      await (item.kind === "SUPPORT_CASE" ? claimCase : claimReport)({ variables: { id: item.id } });
      router.push(workHref(item));
    } catch (cause) {
      notify(errorMessage(cause), "error");
      void refetch().catch(() => undefined);
    }
  }

  const choose = (next: WorkKind | null) => { setKind(next); setPage(1); };

  return (
    <section aria-label="Việc cần xử lý">
      <PageHeader
        title="Việc cần xử lý"
        description={counts.length || queue ? `${formatNumber(all)} việc đang chờ${urgent ? ` · ${formatNumber(urgent)} việc khẩn` : ""}` : undefined}
        action={<Button variant="secondary" disabled={loading} onClick={() => { setNow(Date.now()); void refetch().catch(() => undefined); }}><RefreshCw className={cn("size-4", loading && "animate-spin")} aria-hidden />Làm mới</Button>}
      />
      <Card className="overflow-hidden">
        <div className="flex flex-wrap gap-2 border-b border-line p-3" role="group" aria-label="Lọc theo nhóm việc">
          <Filter label="Tất cả" total={all} active={kind === null} onClick={() => choose(null)} />
          {KINDS.map((key) => {
            const count = counts.find((entry) => entry.kind === key);
            return count || kind === key
              ? <Filter key={key} label={WORK_KIND[key].label} total={count?.total ?? 0} urgent={count?.urgent} active={kind === key} onClick={() => choose(key)} />
              : null;
          })}
        </div>
        {error && !queue ? <ErrorState error={error} onRetry={() => void refetch().catch(() => undefined)} />
          : !queue ? <TableSkeleton />
          : queue.items.length === 0 ? <EmptyState title="Không còn việc nào chờ xử lý" description="Yêu cầu hỗ trợ, chuyến trễ, giao dịch lệch và giấy tờ mới sẽ xuất hiện ở đây." />
          : <ul className="divide-y divide-line">
              {queue.items.map((item) => <Row key={`${item.kind}:${item.id}`} item={item} now={now} disabled={claiming} onClaim={() => void claim(item)} />)}
            </ul>}
        {error && queue ? <p role="alert" className="border-t border-line bg-amber-50 px-4 py-2 text-sm text-amber-900">Chưa cập nhật được danh sách mới nhất. {errorMessage(error)}</p> : null}
        {queue && queue.total > queue.pageSize ? <Pagination page={queue.page} pageSize={queue.pageSize} total={queue.total} onPageChange={setPage} /> : null}
      </Card>
    </section>
  );
}

function Filter({ label, total, urgent = 0, active, onClick }: { label: string; total: number; urgent?: number; active: boolean; onClick: () => void }) {
  return (
    <button type="button" aria-pressed={active} onClick={onClick}
      className={cn("inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-brand-600",
        active ? "border-brand-700 bg-brand-700 text-white" : "border-line bg-white hover:bg-brand-50")}>
      {label}
      <span className={cn("rounded-full px-2 text-xs tabular-nums", active ? "bg-white/20" : urgent ? "bg-red-50 text-red-700" : "bg-gray-100 text-muted")}>
        {formatNumber(total)}{urgent ? <span className="sr-only">, {urgent} việc khẩn</span> : null}
      </span>
    </button>
  );
}

function Row({ item, now, disabled, onClaim }: { item: WorkItem; now: number; disabled: boolean; onClaim: () => void }) {
  const Icon = ICONS[item.kind], { label, person } = WORK_KIND[item.kind];
  const title = workTitle(item);
  return (
    <li className={cn("flex flex-wrap items-center gap-x-4 gap-y-3 border-l-4 px-4 py-3.5 sm:flex-nowrap",
      item.level === "URGENT" ? "border-l-red-500" : item.level === "HIGH" ? "border-l-amber-400" : "border-l-transparent")}>
      <Icon className="hidden size-5 shrink-0 text-brand-700 sm:block" aria-hidden />
      <div className="min-w-0 flex-1 basis-full sm:basis-auto">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge meta={WORK_LEVEL[item.level]} />
          <span className="text-xs text-muted">{label}</span>
        </div>
        <Link href={workHref(item)} className="mt-1 block font-medium break-words hover:text-brand-700 hover:underline">{title}</Link>
        <p className="text-sm">{WORK_REASON[item.reason]}{item.amount ? ` · ${formatCurrency(Number(item.amount))}` : ""}</p>
        {item.subject ? <p className="text-sm text-muted">{person}: {item.subject}</p> : null}
      </div>
      <p className="flex shrink-0 items-center gap-1.5 text-sm text-muted tabular-nums" title={`Từ ${formatDateTime(item.since)}`}>
        <Clock3 className="size-4" aria-hidden /><span><span className="sr-only">Đã chờ </span>{waitingTime(item.since, now)}</span>
      </p>
      <div className="ml-auto flex w-36 shrink-0 justify-end">
        {canClaim(item)
          ? <Button size="sm" disabled={disabled} onClick={onClaim} aria-label={`Nhận xử lý: ${title}`}>Nhận xử lý</Button>
          : <Link href={workHref(item)} className={buttonClass("secondary", "sm")} aria-label={`${item.reason === "ASSIGNED_TO_ME" ? "Tiếp tục" : "Mở"}: ${title}`}>{item.reason === "ASSIGNED_TO_ME" ? "Tiếp tục" : "Mở"}<ChevronRight className="size-4" aria-hidden /></Link>}
      </div>
    </li>
  );
}
