import { gql, type TypedDocumentNode } from "@apollo/client";
import { DRIVER_DOCUMENT_TYPE, type Tone } from "./labels";
import type { DriverVerificationType } from "./types";

export type WorkKind = "SUPPORT_CASE" | "CONVERSATION_REPORT" | "TRIP" | "UNPAID_BOOKING" | "WALLET" | "DRIVER_DOCUMENT" | "VEHICLE_DOCUMENT";
export type WorkLevel = "URGENT" | "HIGH" | "NORMAL";
export type WorkReason =
  | "PRIORITY_CASE" | "UNASSIGNED" | "ASSIGNED_TO_ME" | "TRIP_NOT_STARTED" | "TRIP_NOT_FINISHED"
  | "DRIVER_REPORTED_UNPAID" | "RECEIPT_UNCONFIRMED" | "TRANSFER_MISMATCH" | "CHECKOUT_UNAVAILABLE"
  | "WITHDRAWAL_STALLED" | "WITHDRAWAL_NOT_REFUNDED" | "DOCUMENT_PENDING";

export type WorkItem = {
  id: string; kind: WorkKind; level: WorkLevel; reason: WorkReason;
  title: string | null; subject: string | null; tripId: string | null; amount: string | null; since: string;
};
export type WorkQueue = {
  total: number; page: number; pageSize: number;
  counts: { kind: WorkKind; total: number; urgent: number }[]; items: WorkItem[];
};

export const WORK_QUEUE: TypedDocumentNode<{ adminWorkQueue: WorkQueue }, { kind: WorkKind | null; page: number }> = gql`
  query AdminWorkQueue($kind: AdminWorkKind, $page: Int!) {
    adminWorkQueue(kind: $kind, page: $page) {
      total page pageSize
      counts { kind total urgent }
      items { id kind level reason title subject tripId amount since }
    }
  }
`;

export const CLAIM_CASE = gql`mutation ClaimQueuedSupportCase($id: ID!) { claimSupportCase(id: $id) { id status assignedAdminId } }`;
export const CLAIM_REPORT = gql`mutation ClaimQueuedConversationReport($id: ID!) { claimConversationReport(id: $id) }`;

export const WORK_KIND: Record<WorkKind, { label: string; person: string }> = {
  SUPPORT_CASE: { label: "Yêu cầu hỗ trợ", person: "Người gửi" },
  CONVERSATION_REPORT: { label: "Báo cáo hội thoại", person: "Người gửi" },
  TRIP: { label: "Chuyến trễ giờ", person: "Tài xế" },
  UNPAID_BOOKING: { label: "Chưa xác nhận thu", person: "Hành khách" },
  WALLET: { label: "Giao dịch ví", person: "Tài xế" },
  DRIVER_DOCUMENT: { label: "Giấy tờ tài xế", person: "Tài xế" },
  VEHICLE_DOCUMENT: { label: "Giấy tờ xe", person: "Chủ xe" },
};

export const WORK_LEVEL: Record<WorkLevel, { label: string; tone: Tone }> = {
  URGENT: { label: "Khẩn", tone: "bad" },
  HIGH: { label: "Cần sớm", tone: "pending" },
  NORMAL: { label: "Thường", tone: "neutral" },
};

/** Chỉ nêu dữ kiện đã ghi nhận, không kết luận lỗi thuộc về ai. */
export const WORK_REASON: Record<WorkReason, string> = {
  PRIORITY_CASE: "Yêu cầu ưu tiên, chưa có người nhận",
  UNASSIGNED: "Chưa có người nhận",
  ASSIGNED_TO_ME: "Bạn đang phụ trách, chưa công bố kết quả",
  TRIP_NOT_STARTED: "Đã quá giờ khởi hành, có khách xác nhận nhưng chưa bắt đầu",
  TRIP_NOT_FINISHED: "Đã quá giờ đến dự kiến hơn 1 giờ, chuyến chưa kết thúc",
  DRIVER_REPORTED_UNPAID: "Tài xế báo chưa nhận được tiền",
  RECEIPT_UNCONFIRMED: "Hoàn thành hơn 24 giờ, chưa xác nhận thu tiền",
  TRANSFER_MISMATCH: "Khoản chuyển vào ví chưa khớp, cần đối soát",
  CHECKOUT_UNAVAILABLE: "Lệnh nạp ví chưa có liên kết thanh toán",
  WITHDRAWAL_STALLED: "Lệnh rút chưa hoàn tất sau 24 giờ",
  WITHDRAWAL_NOT_REFUNDED: "Lệnh rút thất bại, chưa thấy hoàn tiền vào ví",
  DOCUMENT_PENDING: "Đang chờ xét duyệt",
};

export function workTitle({ kind, title }: WorkItem): string {
  if (kind === "DRIVER_DOCUMENT" && title) return DRIVER_DOCUMENT_TYPE[title as DriverVerificationType] ?? title;
  return title ?? (kind === "CONVERSATION_REPORT" ? "Đăng ký định kỳ" : WORK_KIND[kind].label);
}

export function workHref({ kind, id, title, tripId }: WorkItem): string {
  switch (kind) {
    case "SUPPORT_CASE": return `/support-cases?case=${encodeURIComponent(id)}`;
    case "CONVERSATION_REPORT": return `/support-cases?report=${encodeURIComponent(id)}`;
    case "TRIP": return `/trips/${encodeURIComponent(id)}`;
    case "UNPAID_BOOKING": return tripId ? `/trips/${encodeURIComponent(tripId)}` : "/operations/payments";
    case "WALLET": return `/payouts?reference=${encodeURIComponent(title ?? id)}`;
    case "DRIVER_DOCUMENT": return `/verifications/drivers?id=${encodeURIComponent(id)}`;
    case "VEHICLE_DOCUMENT": return `/verifications/vehicles?id=${encodeURIComponent(id)}`;
  }
}

/** Yêu cầu hỗ trợ và báo cáo hội thoại phải có người nhận trước khi xử lý. */
export const canClaim = ({ kind, reason }: WorkItem) =>
  (kind === "SUPPORT_CASE" || kind === "CONVERSATION_REPORT") && reason !== "ASSIGNED_TO_ME";

export function waitingTime(since: string, now: number): string {
  const minutes = Math.max(Math.floor((now - Date.parse(since)) / 60000), 0);
  if (minutes < 60) return `${minutes} phút`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)} giờ`;
  return `${Math.floor(minutes / 1440)} ngày`;
}

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
/** Mã bản ghi lấy từ địa chỉ trang. Giá trị sai định dạng được bỏ qua. */
export const recordId = (value: string | string[] | undefined): string | undefined =>
  typeof value === "string" && UUID.test(value) ? value : undefined;
