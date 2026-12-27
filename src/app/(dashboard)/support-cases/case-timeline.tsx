import type { TimelineEntry } from "@/lib/support-case";
import { CONDUCT_ROLE_LABEL } from "@/lib/account-conduct";
import { cn, formatDateTime, formatDuration } from "@/lib/utils";

const LABELS: Record<string, string> = {
  BOOKING_REQUESTED: "Khách gửi yêu cầu đặt chỗ",
  BOOKING_CONFIRMED: "Chỗ được xác nhận",
  DEPARTURE_PLANNED: "Giờ khởi hành dự kiến",
  TRIP_STARTED: "Tài xế bắt đầu chuyến",
  PICKUP_PLANNED: "Giờ hẹn đón",
  DRIVER_ARRIVED: "Tài xế báo đã đến điểm đón",
  BOARD: "Khách lên xe",
  BOOKING_CANCELLED: "Lượt đặt bị hủy",
  DROPOFF_PLANNED: "Giờ trả khách dự kiến",
  ALIGHT: "Khách xuống xe",
  TRIP_COMPLETED: "Kết thúc chuyến",
  RECEIPT_CONFIRMED: "Xác nhận đã thu tiền",
  UNPAID_REPORTED: "Báo chưa nhận được tiền",
  CASE_OPENED: "Gửi yêu cầu hỗ trợ này",
};

/** Mốc thực tế được so với mốc hẹn tương ứng. */
const PLANNED_FOR: Record<string, string> = {
  DRIVER_ARRIVED: "PICKUP_PLANNED",
  BOARD: "PICKUP_PLANNED",
  ALIGHT: "DROPOFF_PLANNED",
};
const EXPECTED = ["DRIVER_ARRIVED", "BOARD", "ALIGHT"];

function difference(entry: TimelineEntry, entries: TimelineEntry[]) {
  const planned = entries.find(({ kind }) => kind === PLANNED_FOR[entry.kind]);
  if (!planned) return null;
  const minutes = Math.round((Date.parse(entry.occurredAt) - Date.parse(planned.occurredAt)) / 60000);
  if (!minutes) return "đúng giờ hẹn";
  return `${minutes > 0 ? "sau" : "trước"} giờ hẹn ${formatDuration(Math.abs(minutes))}`;
}

export function CaseTimeline({ entries, openedAt, forBooking }: { entries: TimelineEntry[]; openedAt: string; forBooking: boolean }) {
  const opened: TimelineEntry = { kind: "CASE_OPENED", occurredAt: openedAt, planned: false, actorRole: null, note: null };
  const all = [...entries, opened].sort((a, b) => Date.parse(a.occurredAt) - Date.parse(b.occurredAt));
  const missing = forBooking ? EXPECTED.filter((kind) => !entries.some((entry) => entry.kind === kind)) : [];
  return (
    <section className="rounded-2xl border border-line bg-white p-5" aria-label="Diễn biến">
      <h3 className="font-semibold">Diễn biến</h3>
      <ol className="mt-4">
        {all.map((entry, index) => {
          const gap = difference(entry, entries);
          return (
            <li key={`${entry.kind}:${entry.occurredAt}`} className="relative pb-4 pl-6 text-sm last:pb-0">
              {index < all.length - 1 ? <span aria-hidden className="absolute top-3 bottom-0 left-[5px] mt-1 w-px bg-line" /> : null}
              <span
                aria-hidden
                className={cn(
                  "absolute top-1 left-0 size-[11px] rounded-full border-2",
                  entry.planned ? "border-brand-300 bg-white" : entry.kind === "CASE_OPENED" ? "border-red-600 bg-red-600" : "border-brand-700 bg-brand-700",
                )}
              />
              <p className={entry.planned ? "text-muted" : "font-medium"}>
                {LABELS[entry.kind] ?? entry.kind}
                {entry.kind === "BOOKING_CANCELLED" && entry.actorRole ? ` bởi ${CONDUCT_ROLE_LABEL[entry.actorRole].toLowerCase()}` : ""}
              </p>
              <p className="text-muted">{formatDateTime(entry.occurredAt)}{gap ? <span className="font-medium text-ink"> · {gap}</span> : null}</p>
              {entry.note ? <p className="mt-0.5 whitespace-pre-wrap break-words">{entry.note}</p> : null}
            </li>
          );
        })}
      </ol>
      {missing.length ? (
        <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm">
          Chưa ghi nhận: {missing.map((kind) => LABELS[kind].toLowerCase()).join(", ")}. Thiếu mốc không có nghĩa là một bên có lỗi.
        </p>
      ) : null}
    </section>
  );
}
