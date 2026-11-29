"use client";

import { gql, type TypedDocumentNode } from "@apollo/client";
import { useQuery } from "@apollo/client/react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, EmptyState, ErrorState, TableSkeleton } from "@/components/ui/misc";
import type { AuditFilter, CursorPage } from "@/lib/trip-operations.graphql";
import { formatDateTime } from "@/lib/utils";

type EnrollmentChange = {
  id: string;
  enrollmentId: string;
  actorName: string;
  operation: string;
  createdAt: string;
  previousStatus: string | null;
  nextStatus: string | null;
  approvedWeekdays: number[] | null;
  pendingWeekdays: number[] | null;
};

const QUERY: TypedDocumentNode<
  { adminRecurringEnrollmentChanges: CursorPage<EnrollmentChange> },
  { filter: AuditFilter }
> = gql`
  query AdminRecurringEnrollmentChanges($filter: TripAuditFilter) {
    adminRecurringEnrollmentChanges(filter: $filter) {
      endCursor hasNextPage
      items { id enrollmentId actorName operation createdAt previousStatus nextStatus approvedWeekdays pendingWeekdays }
    }
  }
`;

const OPERATIONS: Record<string, string> = {
  REQUEST: "Gửi đăng ký", UPDATE_WEEKDAYS: "Đổi ngày trong tuần",
  APPROVE: "Duyệt đăng ký", REJECT: "Từ chối đăng ký", MODE: "Đổi chế độ",
  CONSENT: "Xác nhận lại phạm vi", STOP: "Dừng đăng ký", SKIP: "Bỏ qua ngày",
  TEMPLATE_IMPACT: "Mẫu lịch thay đổi", ACCEPT_OCCURRENCE: "Nhận chuyến theo lịch",
  DECLINE_OCCURRENCE: "Bỏ qua chuyến", CANCEL_SELECTED_INTENT: "Yêu cầu hủy đặt chỗ",
  CANCEL_SELECTED_RESULT: "Kết quả hủy đặt chỗ",
};

const STATES: Record<string, string> = {
  PENDING_APPROVAL: "Chờ duyệt", APPROVED: "Đã duyệt", NEEDS_CONSENT: "Cần xác nhận lại",
  REJECTED: "Đã từ chối", STOPPED: "Đã dừng",
};

const DAYS = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
const daysLabel = (values: number[]) => values.map((value) => DAYS[value] ?? value).join(", ");

export function RecurringEnrollmentChanges({ filter }: { filter: AuditFilter }) {
  const [after, setAfter] = useState<string>();
  const { data, loading, error, refetch } = useQuery(QUERY, {
    variables: { filter: { ...filter, first: 20, after } },
    fetchPolicy: "network-only",
  });
  const page = data?.adminRecurringEnrollmentChanges;

  return (
    <Card aria-busy={loading}>
      <CardHeader title="Lịch sử đăng ký định kỳ" />
      {error ? <ErrorState error={error} onRetry={() => refetch()} /> :
        loading ? <TableSkeleton /> :
        !page?.items.length ? <EmptyState title="Không có thay đổi phù hợp" /> :
        <div className="divide-y divide-line">{page.items.map((item) => (
          <details key={item.id} className="px-4 py-3">
            <summary className="cursor-pointer rounded text-sm">
              <span className="font-semibold"> {OPERATIONS[item.operation] ?? item.operation} · {item.actorName}</span>
              <span className="ml-2 inline-block text-muted">{formatDateTime(item.createdAt)}</span>
            </summary>
            <dl className="mt-3 grid gap-3 rounded-lg bg-canvas p-3 text-sm sm:grid-cols-2">
              <div><dt className="text-muted">Mã đăng ký</dt><dd className="break-all">{item.enrollmentId}</dd></div>
              {item.previousStatus ? <div><dt className="text-muted">Trạng thái trước</dt><dd>{STATES[item.previousStatus] ?? item.previousStatus}</dd></div> : null}
              {item.nextStatus ? <div><dt className="text-muted">Trạng thái sau</dt><dd>{STATES[item.nextStatus] ?? item.nextStatus}</dd></div> : null}
              {item.approvedWeekdays?.length ? <div><dt className="text-muted">Các thứ đã duyệt</dt><dd>{daysLabel(item.approvedWeekdays)}</dd></div> : null}
              {item.pendingWeekdays?.length ? <div><dt className="text-muted">Các thứ đang chờ duyệt</dt><dd>{daysLabel(item.pendingWeekdays)}</dd></div> : null}
            </dl>
          </details>
        ))}</div>}
      {after || page?.endCursor && page.hasNextPage ? (
        <div className="flex flex-wrap gap-2 border-t border-line p-3">
          {after ? <Button size="sm" variant="secondary" disabled={loading} onClick={() => setAfter(undefined)}>Về đầu</Button> : null}
          {page?.endCursor && page.hasNextPage ? <Button size="sm" variant="secondary" disabled={loading} onClick={() => setAfter(page.endCursor ?? undefined)}>Xem tiếp</Button> : null}
        </div>
      ) : null}
    </Card>
  );
}
