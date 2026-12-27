"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCheck, Clock3, Mail, Ticket } from "lucide-react";
import { ReviewFeedback } from "./review-feedback";
import { formatDateTime } from "@/lib/utils";

export interface OperationalRow { id: string; reference: string; subject: string; status: string; amount: string | null; detail: string | null; createdAt: string; platformFee?: string | null; receiptAmount?: string | null; receiptAt?: string | null; receiptMethod?: string | null; tripId?: string | null; pushState?: string | null; pushUpdatedAt?: string | null }
const STATUS: Record<string, string> = {
  PENDING: "Chờ xử lý", CONFIRMED: "Đã xác nhận", COMPLETED: "Hoàn thành", CANCELLED: "Đã hủy",
  REJECTED: "Từ chối", EXPIRED: "Hết hạn", PAID: "Đã thanh toán", READ: "Đã đọc", UNREAD: "Chưa đọc",
  RECEIVED: "Đã xác nhận thu", UNCONFIRMED: "Chưa xác nhận thu", NOT_REQUIRED: "Không yêu cầu thu",
  AS_DRIVER: "Đánh giá tài xế", AS_PASSENGER: "Đánh giá hành khách",
};
function State({ value }: { value: string }) {
  return <span className={`inline-flex rounded-md px-2 py-1 text-[11px] font-medium ${["PAID", "RECEIVED", "CONFIRMED", "COMPLETED", "READ"].includes(value) ? "bg-brand-50 text-brand-800" : ["PENDING", "UNREAD"].includes(value) ? "bg-amber-50 text-amber-800" : "bg-gray-100 text-muted"}`}>{STATUS[value] ?? value}</span>;
}
function Money({ value }: { value: string | null }) {
  // Keep the API's decimal string intact, including when it cannot be parsed safely.
  return <span className="font-mono font-semibold tabular-nums">{value === null ? "Chưa có số tiền" : `${value} VND`}</span>;
}

export function OperationalRecordLayouts({ section, rows }: { section: string; rows: OperationalRow[] }) {
  if (section === "notifications") return <NotificationInbox rows={rows} />;
  if (section === "reviews") return <ReviewFeedback rows={rows} />;
  if (section === "bookings") return (
    <div className="divide-y divide-line">
      {rows.map((row) => (
        <article key={row.id} className="grid gap-1 px-4 py-3 text-sm sm:grid-cols-[minmax(0,1fr)_auto]">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Ticket className="size-4 shrink-0 text-muted" aria-hidden />
              <span className="font-semibold">{row.reference} · {row.subject}</span>
              <State value={row.status} />
            </div>
            <p className="mt-1 break-words text-muted">{row.detail || "Chưa có đoạn đường đã lưu"}</p>
            {row.tripId ? <Link href={`/trips/${row.tripId}`} className="mt-2 inline-block text-brand-700 hover:underline">Xem chuyến và mốc đặt chỗ</Link> : null}
          </div>
          <div className="sm:text-right">
            <p className="text-xs text-muted">{formatDateTime(row.createdAt)}</p>
            {row.amount === null ? <p className="mt-1 text-xs text-muted">Chưa có giá đã chốt</p> : <p className="mt-1"><Money value={row.amount} /></p>}
          </div>
        </article>
      ))}
    </div>
  );
  if (section === "audit") return <AuditRows rows={rows} />;
  return (
    <div className="divide-y divide-line">
      <p className="px-4 py-3 text-sm text-muted">Đối chiếu giá đã chốt, phí nền tảng và xác nhận thu theo từng đặt chỗ.</p>
      {rows.map((row) => (
        <details key={row.id} className="px-4 py-3">
          <summary className="cursor-pointer rounded text-sm">
            <span className="font-semibold"> {row.reference} · {row.subject}</span>
            <span className="ml-2 inline-flex"><State value={row.status} /></span>
          </summary>
          <dl className="mt-3 grid gap-3 rounded-lg bg-canvas p-3 text-sm sm:grid-cols-2">
            <div><dt className="text-muted">Giá đã chốt</dt><dd><Money value={row.amount} /></dd></div>
            <div><dt className="text-muted">Phí nền tảng đã lưu</dt><dd><Money value={row.platformFee ?? null} /></dd></div>
            <div><dt className="text-muted">Số tiền xác nhận thu</dt><dd><Money value={row.receiptAmount ?? null} /></dd></div>
            <div><dt className="text-muted">Thời điểm xác nhận</dt><dd>{formatDateTime(row.receiptAt)}</dd></div>
            {row.receiptMethod ? <div><dt className="text-muted">Hình thức</dt><dd>{row.receiptMethod === "CASH" ? "Tiền mặt" : row.receiptMethod === "BANK_TRANSFER" ? "Chuyển khoản" : row.receiptMethod}</dd></div> : null}
          </dl>
          {row.tripId ? <Link href={`/trips/${row.tripId}`} className="mt-2 inline-block text-sm text-brand-700 hover:underline">Xem hành trình</Link> : null}
        </details>
      ))}
    </div>
  );
}

const AUDIT_ACTIONS: Record<string, string> = {
  DRIVER_VERIFICATION: "Xét duyệt hồ sơ tài xế",
  VEHICLE_VERIFICATION: "Xét duyệt hồ sơ phương tiện",
  SUPPORT_CASE: "Xử lý yêu cầu hỗ trợ",
  CONDUCT_RULE: "Quy tắc tuân thủ",
  CONVERSATION_REPORT: "Báo cáo hội thoại",
  SYSTEM_SETTING: "Thay đổi cấu hình",
  CONDUCT_DECISION: "Quyết định tuân thủ",
  ACCOUNT_LOCK: "Khoá tài khoản",
};

const AUDIT_RESULTS: Record<string, string> = {
  APPROVED: "Đã duyệt", REJECTED: "Đã từ chối", CLAIMED: "Đã nhận xử lý",
  REASSIGNED: "Đã chuyển xử lý", RECLASSIFIED: "Đã đổi phân loại", LINKED: "Đã liên kết",
  RESOLVED: "Đã giải quyết", REOPENED: "Đã mở lại", RECORDED: "Đã ghi nhận", REVERSED: "Đã đảo quyết định",
  REQUESTED: "Đã đặt lệnh khoá", CANCELLED: "Đã huỷ lệnh khoá", UNLOCKED: "Đã mở khoá",
};

/** Backend ghi "KẾT_QUẢ" hoặc "KẾT_QUẢ · lý do". */
function auditResult(detail: string): string {
  const [code, ...rest] = detail.split(" · ");
  return [AUDIT_RESULTS[code] ?? code, ...rest].join(" · ");
}

function AuditRows({ rows }: { rows: OperationalRow[] }) {
  return (
    <div className="divide-y divide-line">
      {rows.map((row) => (
        <details key={row.id} className="px-4 py-3">
          <summary className="cursor-pointer rounded text-sm">
            <span className="font-semibold"> {AUDIT_ACTIONS[row.status] ?? row.status}</span>
            <span className="ml-2 inline-block text-muted">{formatDateTime(row.createdAt)}</span>
          </summary>
          <dl className="mt-3 grid gap-3 rounded-lg bg-canvas p-3 text-sm sm:grid-cols-2">
            <div><dt className="text-muted">Người thao tác</dt><dd>{row.subject || "Chưa ghi nhận"}</dd></div>
            <div><dt className="text-muted">Kết quả</dt><dd>{row.detail ? auditResult(row.detail) : "Chưa ghi nhận"}</dd></div>
            <div><dt className="text-muted">{row.status === "SYSTEM_SETTING" ? "Khóa cấu hình" : row.status === "ACCOUNT_LOCK" ? "Mã người dùng" : "Mã hồ sơ"}</dt><dd className="break-all">{row.reference}</dd></div>
          </dl>
        </details>
      ))}
    </div>
  );
}

const PUSH_STATES: Record<string, string> = {
  PENDING: "Chờ gửi", LEASED: "Đang xử lý", ACCEPTED: "Nhà cung cấp đã chấp nhận",
  NO_DEVICE: "Không có thiết bị nhận", SKIPPED: "Đã bỏ qua", FAILED: "Gửi thất bại", EXPIRED: "Đã hết hạn",
};

function NotificationInbox({ rows }: { rows: OperationalRow[] }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = rows.find((row) => row.id === selectedId) ?? rows[0];
  return <div className="grid lg:grid-cols-[minmax(14rem,2fr)_minmax(0,3fr)]">
    <div className="max-h-[45dvh] overflow-y-auto border-b lg:max-h-[65dvh] border-line lg:border-r lg:border-b-0" aria-label="Thông báo">
      {rows.map((row) => <button key={row.id} type="button" aria-pressed={selected?.id === row.id} onClick={() => setSelectedId(row.id)} className={`rs-review-queue-item block w-full border-b border-line/70 border-l-2 px-4 py-3 text-left ${selected?.id === row.id ? "border-l-brand-700 bg-brand-50/50" : "border-l-transparent hover:bg-gray-50"}`}>
        <span className="flex items-center gap-2 text-xs text-muted">{row.status === "UNREAD" ? <span className="size-1.5 rounded-full bg-brand-600" /> : <CheckCheck className="size-3" aria-hidden />}Người nhận: {row.subject}<span className="sr-only"> · {STATUS[row.status] ?? row.status}</span></span>
        <span className="mt-2 block truncate text-sm font-semibold">{row.detail ?? row.reference}</span><span className="mt-2 block text-xs text-muted">{formatDateTime(row.createdAt)}</span>
      </button>)}
    </div>
    {selected ? <article key={selected.id} className="rs-record-enter min-w-0 break-words p-4 sm:p-5">
      <div className="mb-4 flex items-center justify-between"><Mail className="size-6 text-brand-600" aria-hidden /><State value={selected.status} /></div>
      <h2 className="text-lg font-semibold">{selected.detail ?? "Chưa có tiêu đề"}</h2><p className="mt-3 text-sm text-muted">Người nhận: {selected.subject}</p>
      <p className="mt-3 text-sm text-muted">Push · {selected.pushState ? PUSH_STATES[selected.pushState] ?? selected.pushState : "Chưa ghi nhận tác vụ gửi"}</p>
      {selected.pushUpdatedAt ? <p className="mt-1 text-xs text-muted">Cập nhật push {formatDateTime(selected.pushUpdatedAt)}</p> : null}
      <dl className="mt-4 space-y-2 border-t border-line pt-3 text-xs text-muted"><div className="flex gap-2"><Clock3 className="size-3.5 shrink-0" aria-hidden /><dt className="sr-only">Thời điểm</dt><dd>{formatDateTime(selected.createdAt)}</dd></div><div className="flex gap-2"><ArrowRight className="size-3.5 shrink-0" aria-hidden /><dt className="sr-only">Tham chiếu</dt><dd className="break-all">{selected.reference}</dd></div></dl>
      {selected.tripId ? <Link href={`/trips/${selected.tripId}`} className="mt-3 inline-block text-sm text-brand-700 hover:underline">Xem chuyến liên quan</Link> : null}
      <p className="mt-3 text-xs text-muted">Chỉ xem lịch sử. Mở tại đây không đổi trạng thái đã đọc của người nhận.</p>
    </article> : null}
  </div>;
}
