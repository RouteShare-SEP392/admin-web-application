"use client";

import { gql, type TypedDocumentNode } from "@apollo/client";
import { useQuery } from "@apollo/client/react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, EmptyState, ErrorState, TableSkeleton } from "@/components/ui/misc";
import { Pagination } from "@/components/ui/table";
import type { Tone } from "@/lib/labels";
import type { Trip } from "@/lib/types";
import { formatCurrency, formatDateTime, formatNumber } from "@/lib/utils";

interface VarianceResult {
  label: string;
  shortLabel: string;
  tone: Tone;
}

export function computeDepartureVariance(
  plannedIso: string,
  actualIso?: string | null,
  status?: string,
): VarianceResult {
  const planned = Date.parse(plannedIso);
  const actual = actualIso ? Date.parse(actualIso) : NaN;
  if (!Number.isFinite(planned) || (actualIso && !Number.isFinite(actual))) {
    return { label: "Không có mốc giờ hợp lệ", shortLabel: "Thiếu dữ liệu", tone: "neutral" };
  }

  if (!actualIso) {
    const minutes = Math.floor((Date.now() - planned) / 60_000);
    return status === "PUBLISHED" && minutes > 0
      ? { label: "Đã qua giờ dự kiến, chưa có mốc xuất phát", shortLabel: `Qua giờ hẹn ${minutes} phút`, tone: "pending" }
      : { label: "Chưa có mốc xuất phát", shortLabel: "Chưa ghi nhận", tone: "neutral" };
  }

  const minutes = Math.round((actual - planned) / 60_000);
  if (minutes === 0) return { label: "Khởi hành đúng phút dự kiến", shortLabel: "Đúng phút hẹn", tone: "good" };
  return minutes < 0
    ? { label: "Khởi hành trước giờ dự kiến", shortLabel: `Sớm ${Math.abs(minutes)} phút`, tone: "active" }
    : { label: "Khởi hành sau giờ dự kiến", shortLabel: `Muộn ${minutes} phút`, tone: "pending" };
}

type JourneyBooking = {
  id: string;
  bookingCode: string;
  passengerName: string;
  status: string;
  seats: number;
  pickupLabel: string | null;
  dropoffLabel: string | null;
  plannedPickupAt: string | null;
  plannedDropoffAt: string | null;
  arrivedAt: string | null;
  boardedAt: string | null;
  alightedAt: string | null;
  reasonCode: string | null;
  explanation: string | null;
  finalizedAmount: string | null;
  receiptAmount: string | null;
  receiptAt: string | null;
  exemptionReason: string | null;
};

const QUERY: TypedDocumentNode<
  { adminJourneyBookings: { items: JourneyBooking[]; total: number; page: number; pageSize: number } },
  { tripId: string; input: { page: number; pageSize: number } }
> = gql`
  query AdminJourneyBookings($tripId: ID!, $input: AdminPageInput!) {
    adminJourneyBookings(tripId: $tripId, input: $input) {
      total page pageSize
      items {
        id bookingCode passengerName status seats pickupLabel dropoffLabel
        plannedPickupAt plannedDropoffAt arrivedAt boardedAt alightedAt reasonCode explanation
        finalizedAmount receiptAmount receiptAt exemptionReason
      }
    }
  }
`;

const STATUSES: Record<string, string> = {
  PENDING: "Chờ duyệt",
  CONFIRMED: "Đã xác nhận",
  CANCELLED: "Đã hủy",
  REJECTED: "Đã từ chối",
  EXPIRED: "Hết hạn",
  COMPLETED: "Hoàn thành",
  ABSENT: "Báo vắng",
};

function fact(label: string, value: string) {
  return <div><dt className="text-muted">{label}</dt><dd className="font-medium">{value}</dd></div>;
}

function BookingEvidence({ booking }: { booking: JourneyBooking }) {
  return (
    <details className="px-4 py-3">
      <summary className="cursor-pointer rounded text-sm">
        <span className="font-semibold"> {booking.passengerName} · {booking.bookingCode}</span>
        <span className="ml-2 inline-flex"><Badge>{STATUSES[booking.status] ?? booking.status}</Badge></span>
        <span className="ml-2 inline-block text-muted">{formatNumber(booking.seats)} ghế</span>
      </summary>
      <p className="mt-3 break-words text-sm">{booking.pickupLabel || "Chưa có điểm đón"} → {booking.dropoffLabel || "Chưa có điểm trả"}</p>
      <dl className="mt-3 grid gap-3 rounded-lg bg-canvas p-3 text-sm sm:grid-cols-2">
        {fact("Hẹn đón", formatDateTime(booking.plannedPickupAt))}
        {fact("Dự kiến trả", formatDateTime(booking.plannedDropoffAt))}
        {fact("Có mặt tại điểm đón", booking.arrivedAt ? formatDateTime(booking.arrivedAt) : "Chưa ghi nhận")}
        {fact("Xác nhận lên xe", booking.boardedAt ? formatDateTime(booking.boardedAt) : "Chưa ghi nhận")}
        {fact("Xác nhận xuống xe", booking.alightedAt ? formatDateTime(booking.alightedAt) : "Chưa ghi nhận")}
        {fact("Tiền đã chốt", booking.finalizedAmount === null ? "Chưa ghi nhận" : formatCurrency(Number(booking.finalizedAmount)))}
        {fact("Xác nhận thu", booking.receiptAt ? formatDateTime(booking.receiptAt) : booking.exemptionReason ? "Không yêu cầu thu" : "Chưa ghi nhận")}
        {booking.receiptAmount !== null ? fact("Số tiền đã xác nhận thu", formatCurrency(Number(booking.receiptAmount))) : null}
        {booking.reasonCode ? fact("Mã lý do", booking.reasonCode) : null}
      </dl>
      {booking.explanation ? <p className="mt-2 break-words text-sm text-muted">{booking.explanation}</p> : null}
    </details>
  );
}

export function TripMilestoneAudit({ trip }: { trip: Trip }) {
  const [page, setPage] = useState(1);
  const { data, loading, error, refetch } = useQuery(QUERY, {
    variables: { tripId: trip.id, input: { page, pageSize: 15 } },
    fetchPolicy: "network-only",
  });
  const result = data?.adminJourneyBookings;

  return (
    <Card className="mt-6" aria-busy={loading}>
      <CardHeader title="Mốc hành trình và đặt chỗ" />
      {error ? <ErrorState error={error} onRetry={() => refetch()} /> :
        loading ? <TableSkeleton /> :
        result ? <>
          {result.items.length ? <div className="divide-y divide-line">{result.items.map((booking) =>
            <BookingEvidence key={booking.id} booking={booking} />,
          )}</div> : <EmptyState title="Không có đặt chỗ trong trang này" />}
          <Pagination page={result.page} pageSize={result.pageSize} total={result.total} onPageChange={setPage} />
        </> : <EmptyState title="Chưa nhận được dữ liệu đặt chỗ" />}
    </Card>
  );
}
