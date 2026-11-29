"use client";

import { gql, type TypedDocumentNode } from "@apollo/client";
import { useQuery } from "@apollo/client/react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, EmptyState, ErrorState, TableSkeleton } from "@/components/ui/misc";
import type { AuditFilter, CursorPage } from "@/lib/trip-operations.graphql";
import { formatDate, formatDateTime, formatNumber } from "@/lib/utils";

type Work = {
  id: string;
  kind: string;
  state: string;
  dates: string[];
  dueAt: string;
  retryAt: string;
  attempts: number;
  lastErrorCode: string | null;
  templateVersion: number;
  notices: { inboxCount: number; providerAcceptedCount: number; readCount: number };
};

const QUERY: TypedDocumentNode<
  { adminRecurringWork: CursorPage<Work> },
  { filter: AuditFilter }
> = gql`
  query AdminRecurringWork($filter: TripAuditFilter) {
    adminRecurringWork(filter: $filter) {
      endCursor hasNextPage
      items {
        id kind state dates dueAt retryAt attempts lastErrorCode templateVersion
        notices { inboxCount providerAcceptedCount readCount }
      }
    }
  }
`;

const KINDS: Record<string, string> = {
  GENERATE_BATCH: "Đăng đợt chuyến",
  PROCESS_ENROLLMENT_OCCURRENCE: "Xử lý đăng ký theo ngày",
  SEND_PUBLICATION_REMINDER: "Nhắc đăng chuyến",
};
const STATES: Record<string, string> = {
  PENDING: "Chờ xử lý",
  RUNNING: "Đang xử lý",
  DONE: "Đã xử lý",
  BLOCKED: "Bị chặn",
  OBSOLETE: "Không còn hiệu lực",
  FAILED: "Lỗi xử lý",
};

export function RecurringWorkAudit({ filter }: { filter: AuditFilter }) {
  const [after, setAfter] = useState<string>();
  const { data, loading, error, refetch } = useQuery(QUERY, {
    variables: { filter: { ...filter, first: 20, after } },
    fetchPolicy: "network-only",
  });
  const page = data?.adminRecurringWork;

  return (
    <Card aria-busy={loading}>
      <CardHeader title="Tác vụ định kỳ" />
      {error ? <ErrorState error={error} onRetry={() => refetch()} /> :
        loading ? <TableSkeleton /> :
        !page?.items.length ? <EmptyState title="Không có tác vụ phù hợp" /> :
        <div className="divide-y divide-line">
          {page.items.map((work) => (
            <details key={work.id} className="px-4 py-3">
              <summary className="cursor-pointer rounded text-sm">
                <span className="font-semibold"> {KINDS[work.kind] ?? work.kind}</span>
                <span className="ml-2 inline-block text-muted">{STATES[work.state] ?? work.state} · {formatDateTime(work.dueAt)}</span>
              </summary>
              <dl className="mt-3 grid gap-2 rounded-lg bg-canvas p-3 text-sm sm:grid-cols-2">
                <div><dt className="text-muted">Ngày áp dụng</dt><dd>{work.dates.map(formatDate).join(", ") || "—"}</dd></div>
                <div><dt className="text-muted">Phiên bản mẫu</dt><dd>{formatNumber(work.templateVersion)}</dd></div>
                <div><dt className="text-muted">Số lần thử</dt><dd>{formatNumber(work.attempts)}</dd></div>
                {work.state === "FAILED" || work.state === "PENDING" ? <div><dt className="text-muted">Mốc thử lại</dt><dd>{formatDateTime(work.retryAt)}</dd></div> : null}
                {work.lastErrorCode ? <div><dt className="text-muted">Mã lỗi gần nhất</dt><dd className="break-all">{work.lastErrorCode}</dd></div> : null}
              </dl>
              <section className="mt-3 rounded-lg bg-canvas p-3 text-sm">
                <h3 className="font-semibold">Thông báo liên quan đến tác vụ hoặc kỳ chuyến</h3>
                <dl className="mt-2 grid gap-2 sm:grid-cols-3">
                  <div><dt className="text-muted">Đã lưu trong hộp thư</dt><dd>{formatNumber(work.notices.inboxCount)}</dd></div>
                  <div><dt className="text-muted">Nhà cung cấp chấp nhận push</dt><dd>{formatNumber(work.notices.providerAcceptedCount)}</dd></div>
                  <div><dt className="text-muted">Đã đọc trong hộp thư</dt><dd>{formatNumber(work.notices.readCount)}</dd></div>
                </dl>
              </section>
            </details>
          ))}
        </div>}
      {after || page?.endCursor && page.hasNextPage ? (
        <div className="flex flex-wrap gap-2 border-t border-line p-3">
          {after ? <Button size="sm" variant="secondary" disabled={loading} onClick={() => setAfter(undefined)}>Về đầu</Button> : null}
          {page?.endCursor && page.hasNextPage ? <Button size="sm" variant="secondary" disabled={loading} onClick={() => setAfter(page.endCursor ?? undefined)}>Xem tiếp</Button> : null}
        </div>
      ) : null}
    </Card>
  );
}
