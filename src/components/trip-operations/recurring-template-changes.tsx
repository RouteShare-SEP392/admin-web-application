"use client";

import { gql, type TypedDocumentNode } from "@apollo/client";
import { useQuery } from "@apollo/client/react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, EmptyState, ErrorState, TableSkeleton } from "@/components/ui/misc";
import type { AuditFilter, CursorPage } from "@/lib/trip-operations.graphql";
import { formatCurrency, formatDateTime } from "@/lib/utils";

type Revision = {
  version: number;
  localTime: string;
  weekdays: number[];
  originName: string;
  destinationName: string;
  publicationMode: "AUTOMATIC" | "REMINDER_ONLY" | null;
  restStopNames: string[] | null;
  trip: { totalSeatsOffered: number; costPerKm: number; isInstantBooking: boolean };
};

type Change = {
  id: string;
  ownerName: string;
  createdAt: string;
  operation: string;
  before: Revision | null;
  after: Revision;
};

const QUERY: TypedDocumentNode<
  { adminRecurringTemplateChanges: CursorPage<Change> },
  { filter: AuditFilter }
> = gql`
  query AdminRecurringTemplateChanges($filter: TripAuditFilter) {
    adminRecurringTemplateChanges(filter: $filter) {
      endCursor hasNextPage
      items {
        id ownerName createdAt operation
        before { ...AdminRecurringRevisionFields }
        after { ...AdminRecurringRevisionFields }
      }
    }
  }
  fragment AdminRecurringRevisionFields on RecurringTemplateRevisionView {
    version localTime weekdays originName destinationName publicationMode restStopNames
    trip { totalSeatsOffered costPerKm isInstantBooking }
  }
`;

const OPERATIONS: Record<string, string> = {
  SAVE: "Lưu mẫu",
  SCHEDULE: "Đổi lịch",
  AUTOMATION: "Đổi chế độ đăng",
  ARCHIVE: "Lưu trữ mẫu",
};
const DAYS = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];

function RevisionDetails({ label, revision }: { label: string; revision: Revision | null }) {
  return (
    <section className="min-w-0 space-y-1 rounded-lg bg-canvas p-3 text-sm">
      <h3 className="font-semibold">{label}{revision ? ` · Phiên bản ${revision.version}` : ""}</h3>
      {revision ? <>
        <p className="break-words">{revision.originName} → {revision.destinationName}</p>
        <p>{revision.localTime} · {revision.weekdays.map((day) => DAYS[day] ?? day).join(", ")}</p>
        <p>{revision.trip.totalSeatsOffered} ghế · {formatCurrency(revision.trip.costPerKm)}/km</p>
        <p>{revision.trip.isInstantBooking ? "Duyệt đặt chỗ tự động" : "Duyệt đặt chỗ thủ công"}</p>
        <p>{revision.publicationMode === "AUTOMATIC" ? "Đăng tự động" : revision.publicationMode === "REMINDER_ONLY" ? "Chỉ nhắc đăng" : "Chưa ghi nhận chế độ đăng"}</p>
        {revision.restStopNames?.length ? <p>Điểm nghỉ · {revision.restStopNames.join(", ")}</p> : null}
      </> : <p className="text-muted">Chưa có phiên bản trước.</p>}
    </section>
  );
}

export function RecurringTemplateChanges({ filter }: { filter: AuditFilter }) {
  const [after, setAfter] = useState<string>();
  const { data, loading, error, refetch } = useQuery(QUERY, {
    variables: { filter: { ...filter, first: 20, after } },
    fetchPolicy: "network-only",
  });
  const page = data?.adminRecurringTemplateChanges;

  return (
    <Card aria-busy={loading}>
      <CardHeader title="Lịch sử sửa mẫu định kỳ" />
      {error ? <ErrorState error={error} onRetry={() => refetch()} /> :
        loading ? <TableSkeleton /> :
        !page?.items.length ? <EmptyState title="Không có thay đổi phù hợp" /> :
        <div className="divide-y divide-line">
          {page.items.map((change) => (
            <details key={change.id} className="px-4 py-3">
              <summary className="cursor-pointer rounded text-sm">
                <span className="font-semibold"> {change.ownerName} · {OPERATIONS[change.operation] ?? change.operation}</span>
                <span className="ml-2 inline-block text-muted">{formatDateTime(change.createdAt)}</span>
              </summary>
              <div className="mt-3 grid gap-2 md:grid-cols-2">
                <RevisionDetails label="Trước" revision={change.before} />
                <RevisionDetails label="Sau" revision={change.after} />
              </div>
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
