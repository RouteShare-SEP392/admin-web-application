"use client";

import { useMutation, useQuery } from "@apollo/client/react";
import Link from "next/link";
import { useState } from "react";
import { AccountLockPanel } from "@/components/account-lock-panel";
import { Badge } from "@/components/ui/badge";
import { CONDUCT_ROLE_LABEL } from "@/lib/account-conduct";
import {
  CLAIM, DETAIL, PUBLISH, REASSIGN, RECLASSIFY, REQUEUE, SAVE_EVIDENCE,
  SUPPORT_CASE_STATUS as states, type Admin, type Evidence, type SupportCaseDetail,
} from "@/lib/support-case";
import { CaseSubject } from "./case-subject";
import { CaseTimeline } from "./case-timeline";
import type { Catalog } from "./catalog";
import { ConductDecisionForm } from "./conduct-decision-form";
import { ResultForm } from "./result-form";

const bookingStates: Record<string, string> = {
  PENDING: "Chờ duyệt",
  CONFIRMED: "Đã xác nhận",
  COMPLETED: "Hoàn thành",
  CANCELLED: "Đã hủy",
  EXPIRED: "Hết hạn",
  REJECTED: "Bị từ chối",
};

function evidenceSender(message: Evidence, row: SupportCaseDetail) {
  if (!message.senderId) return "Hệ thống";
  if (!row.bookingId) return "Người tham gia";
  const reporterIsDriver = row.subject.role === "DRIVER";
  const isReporter = message.senderId === row.reporterId;
  const role = isReporter === reporterIsDriver ? "Tài xế" : "Hành khách";
  return isReporter ? `${role} · Người báo cáo` : role;
}

const eventNames: Record<string, string> = {
  CLAIMED: "Nhận xử lý",
  REASSIGNED: "Đổi người xử lý",
  REQUEUED: "Đưa về hàng đợi",
  RECLASSIFIED: "Đổi loại vấn đề",
  LINKED: "Liên kết hồ sơ",
  RESOLVED: "Công bố kết quả",
  REOPENED: "Mở lại hồ sơ",
};
const date = (s: string) =>
  new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(s));
const field = "min-w-0 max-w-full rounded-lg border border-line bg-white px-3 py-2";
const button =
  "rounded-xl bg-brand-700 px-4 py-2 font-semibold text-white disabled:opacity-50";

export function CaseDetail({
  id,
  userId,
  refresh,
  open,
  catalog,
  admins,
  adminsLoaded,
}: {
  id: string;
  userId?: string;
  refresh: () => void;
  open: (id: string) => void;
  catalog?: Catalog;
  admins: Admin[];
  adminsLoaded: boolean;
}) {
  const { data, loading, error, refetch } = useQuery<{
    adminSupportCase: SupportCaseDetail;
  }>(DETAIL, {
    variables: { id },
    fetchPolicy: "no-cache",
  });
  const [claim, claimState] = useMutation(CLAIM);
  const [publish] = useMutation(PUBLISH);
  const [reassign, reassignState] = useMutation(REASSIGN);
  const [requeue, requeueState] = useMutation(REQUEUE);
  const [requeueReason, setRequeueReason] = useState("");
  const [reclassify, classifyState] = useMutation(RECLASSIFY);
  const [saveEvidence, evidenceState] = useMutation(SAVE_EVIDENCE);
  const [newAdmin, setNewAdmin] = useState("");
  const [newIssue, setNewIssue] = useState("");
  const [reason, setReason] = useState("");
  const row = data?.adminSupportCase;
  const update = async (action: () => Promise<unknown>) => {
    try {
      await action();
    } finally {
      void refetch();
      refresh();
    }
  };
  if (loading && !row) return <p role="status">Đang tải hồ sơ…</p>;
  if (error || !row)
    return (
      <p role="alert">
        Không tải được hồ sơ.{" "}
        <button onClick={() => void refetch()}>Thử lại</button>
      </p>
    );
  const handlingLabel = catalog?.issues.find(({ key }) => key === row.handlingIssueKey)?.label ?? row.handlingIssueKey;
  const canReviewConduct = !!userId && row.assignedAdminId === userId;
  return (
    <article className="space-y-4">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <h2 className="text-xl font-bold">{row.issueLabel}</h2>
        <Badge tone={row.status === "RESOLVED" ? "good" : row.status === "ASSIGNED" ? "active" : "pending"}>{states[row.status]}</Badge>
        {row.priority ? <Badge tone="bad">Ưu tiên</Badge> : null}
        <span className="text-sm text-muted">Gửi lúc {date(row.createdAt)}</span>
      </header>
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] items-start gap-4 xl:grid-cols-2">
        <div className="min-w-0 space-y-4">
          <section className="rounded-2xl border border-line bg-white p-5">
            <h3 className="font-semibold">Phản ánh gốc của người gửi</h3>
            <p className="mt-2 text-sm text-muted">{row.prompt}</p>
            <p className="whitespace-pre-wrap break-words">
              {row.answer || "Người gửi chưa thêm mô tả."}
            </p>
          </section>
          <CaseTimeline entries={row.timeline} openedAt={row.createdAt} forBooking={!!row.bookingId} />
          <section className="space-y-2 rounded-2xl border border-line bg-white p-5">
            <h3 className="font-semibold">Thông tin chuyến</h3>
            {row.subjectTripId ? (
              <Link
                href={`/trips/${encodeURIComponent(row.subjectTripId)}`}
                className="inline-flex font-medium text-brand-700 underline underline-offset-4"
              >
                Mở chi tiết chuyến đi
              </Link>
            ) : null}
            <p>
              {date(row.subject.departure)}
              {row.subject.pickup && row.subject.dropoff
                ? ` · ${row.subject.pickup} → ${row.subject.dropoff}`
                : ""}
            </p>
            {row.bookingId ? (
              <>
                <p>
                  Tiền chuyến đã chốt:{" "}
                  {row.finalizedFare == null
                    ? "Chưa có dữ liệu"
                    : new Intl.NumberFormat("vi-VN", {
                        style: "currency",
                        currency: "VND",
                      }).format(Number(row.finalizedFare))}
                </p>
                <p>
                  Xác nhận đã thu:{" "}
                  {row.receiptConfirmedAt
                    ? date(row.receiptConfirmedAt)
                    : "Chưa ghi nhận"}
                </p>
              </>
            ) : null}
            <details open>
              <summary className="cursor-pointer font-semibold">
                Tin nhắn liên quan ({row.messages.length})
              </summary>
              {row.messages.length ? (
                row.messages.map((message) => (
                  <div
                    key={message.id}
                    className="mt-2 whitespace-pre-wrap break-words"
                  >
                    <p className="text-sm">
                      <strong>{evidenceSender(message, row)}</strong> · {date(message.createdAt)}
                    </p>
                    <p>{message.body || "Mốc hội thoại"}</p>
                    {message.senderId &&
                    row.status === "ASSIGNED" &&
                    row.assignedAdminId === userId ? (
                      row.savedEvidence.some((item) => item.id === message.id) ? (
                        <p className="text-sm">Đã lưu vào hồ sơ</p>
                      ) : (
                        <button
                          className="text-sm text-brand-700"
                          disabled={evidenceState.loading}
                          onClick={() =>
                            void update(() =>
                              saveEvidence({
                                variables: { id, messageId: message.id },
                              }),
                            ).catch(() => undefined)
                          }
                        >
                          Lưu vào hồ sơ
                        </button>
                      )
                    ) : null}
                  </div>
                ))
              ) : (
                <p>Không có tin nhắn khả dụng.</p>
              )}
              {evidenceState.error ? (
                <p role="alert">Chưa lưu được tin nhắn.</p>
              ) : null}
            </details>
            {row.savedEvidence.length ? (
              <details>
                <summary className="cursor-pointer font-semibold">
                  Tin nhắn đã lưu ({row.savedEvidence.length})
                </summary>
                {row.savedEvidence.map((message) => (
                  <div
                    key={message.id}
                    className="mt-2 whitespace-pre-wrap break-words"
                  >
                    <p className="text-sm">
                      <strong>{evidenceSender(message, row)}</strong> · {date(message.createdAt)}
                    </p>
                    <p>{message.body || "Mốc hội thoại"}</p>
                  </div>
                ))}
              </details>
            ) : null}
            {row.relatedCaseIds.length ? (
              <details>
                <summary className="cursor-pointer font-semibold">
                  Hồ sơ liên quan ({row.relatedCaseIds.length})
                </summary>
                {row.relatedCaseIds.map((caseId) => (
                  <button
                    key={caseId}
                    className="block break-all py-1 text-brand-700"
                    onClick={() => open(caseId)}
                  >
                    {caseId}
                  </button>
                ))}
              </details>
            ) : null}
            {row.relatedBookings.length ? (
              <details>
                <summary className="cursor-pointer font-semibold">
                  Lượt đặt liên quan ({row.relatedBookings.length})
                </summary>
                {row.relatedBookings.map((booking) => (
                  <div key={booking.id} className="mt-2 border-t border-line pt-2">
                    <p className="font-semibold">{booking.passengerName}</p>
                    <p>
                      {booking.pickup} → {booking.dropoff} ·{" "}
                      {date(booking.plannedPickupAt)}
                    </p>
                  </div>
                ))}
              </details>
            ) : null}
          </section>
        </div>
        <div className="min-w-0 space-y-4">
          {row.status === "ASSIGNED" && row.assignedAdminId !== userId && (
            <p className="rounded-lg bg-amber-50 p-3">Chỉ quản trị viên đang phụ trách mới có thể phản hồi hồ sơ này.</p>
          )}
          {row.status === "QUEUED" ? (
            <button
              className={button}
              disabled={claimState.loading}
              onClick={() =>
                void update(() => claim({ variables: { id } })).catch(
                  () => undefined,
                )
              }
            >
              Nhận xử lý
            </button>
          ) : null}
          {claimState.error ? (
            <p role="alert">
              Chưa nhận được hồ sơ. Hãy kiểm tra trạng thái mới nhất.
            </p>
          ) : null}
          {adminsLoaded && row.status === "ASSIGNED" &&
            !admins.some((admin) => admin.id === row.assignedAdminId) ? (
            <form className="space-y-2" onSubmit={(event) => {
              event.preventDefault();
              if (!requeueReason.trim() || requeueState.loading) return;
              void update(() => requeue({ variables: { id, reason: requeueReason.trim() } }))
                .then(() => setRequeueReason("")).catch(() => undefined);
            }}>
              <p>Người phụ trách hiện không còn quyền xử lý hồ sơ.</p>
              <label className="block font-semibold">Lý do đưa về hàng đợi
                <textarea className={`mt-1 block w-full ${field}`} required maxLength={2000}
                  value={requeueReason} onChange={(event) => setRequeueReason(event.target.value)} />
              </label>
              <button className={button} disabled={!requeueReason.trim() || requeueState.loading}>Đưa về hàng đợi</button>
              {requeueState.error ? <p role="alert">Chưa đưa được hồ sơ về hàng đợi. Hãy kiểm tra trạng thái mới nhất.</p> : null}
            </form>
          ) : null}
          <dl className="grid gap-3 break-words rounded-2xl border border-line bg-white p-5 text-sm sm:grid-cols-2">
            <div>
              <dt className="font-semibold">
                Người gửi ·{" "}
                {row.subject.role === "DRIVER" ? "Tài xế" : "Hành khách"}
              </dt>
              <dd>{row.reporterName || row.reporterId}</dd>
            </div>
            <div>
              <dt className="font-semibold">
                {row.bookingCode ? "Mã đặt chỗ" : row.bookingId ? "Lượt đặt" : "Chuyến đi"}
              </dt>
              <dd className="break-all text-muted">{row.bookingCode || row.bookingId || row.tripId}</dd>
              {row.bookingStatus ? (
                <dd>{bookingStates[row.bookingStatus] ?? "Trạng thái khác"}</dd>
              ) : null}
            </div>
            <div>
              <dt className="font-semibold">Người xử lý</dt>
              <dd>
                {admins.find((admin) => admin.id === row.assignedAdminId)?.name ??
                  row.assignedAdminId ??
                  "Chưa có"}
              </dd>
            </div>
            {row.photoUrls?.length || row.photoLinksUnavailable ? (
              <>
                <dt className="font-medium">Ảnh sự cố</dt>
                <dd className="flex flex-wrap gap-2">
                  {row.photoUrls?.map((url, index) => (
                    <a key={index} href={url} target="_blank" rel="noreferrer"
                      aria-label={`Mở ảnh sự cố ${index + 1}`}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={url} alt={`Ảnh sự cố ${index + 1}`}
                        className="size-16 rounded-md object-cover" referrerPolicy="no-referrer" />
                    </a>
                  ))}
                  {row.photoLinksUnavailable ? (
                    <div className="w-full text-sm">
                      <p role="status">Chưa lấy được liên kết của một hoặc nhiều ảnh. Nội dung hồ sơ vẫn có thể xem và xử lý.</p>
                      <button type="button" className="underline" onClick={() => void refetch()}>Tải lại ảnh</button>
                    </div>
                  ) : null}
                </dd>
              </>
            ) : null}
            {row.callbackPhone ? (
              <div>
                <dt className="font-semibold">Điện thoại đã xác thực</dt>
                <dd>{row.callbackPhone}</dd>
              </div>
            ) : null}
          </dl>
          {row.conductSubjectId && row.conductSubjectName && row.conductGuidance.reportedRole ? (
            <CaseSubject
              key={`${row.conductSubjectId}:${row.conductDecision?.id ?? ""}`}
              userId={row.conductSubjectId}
              name={row.conductSubjectName}
              role={row.conductGuidance.reportedRole}
            />
          ) : null}
          {canReviewConduct ? (
            <section className="space-y-3 rounded-2xl border border-line bg-white p-5 text-sm" aria-label="Đối chiếu quy tắc vi phạm">
              <h3 className="font-semibold">Đối chiếu quy tắc vi phạm</h3>
              <p>Phân loại của Admin dùng để tra quy tắc: <strong>{handlingLabel}</strong></p>
              {row.conductGuidance.reportedRole ? (
                <p>Vai trò của bên còn lại trong lượt đặt: <strong>{CONDUCT_ROLE_LABEL[row.conductGuidance.reportedRole]}</strong></p>
              ) : null}
              <p>{row.conductGuidance.note}</p>
              {!row.conductGuidance.rules.length ? <p className="font-medium">Không có mã vi phạm được gợi ý cho hồ sơ này.</p> : null}
              {row.conductGuidance.rules.map((rule) => (
                <details className="rounded-lg border border-line p-3" key={rule.code}>
                  <summary className="cursor-pointer font-medium">{rule.topicLabel} · {rule.code} · {rule.title} · Mức trừ chuẩn: {rule.points} điểm</summary>
                  <p className="mt-2 text-muted">{rule.guidance}</p>
                </details>
              ))}
              <p className="text-muted">Các mã chỉ để đối chiếu. Chưa đủ căn cứ thì phản hồi hỗ trợ mà không trừ điểm. Công bố kết quả hỗ trợ không ghi quyết định vi phạm.</p>
              {row.conductDecision ? (
                <p className="font-semibold">Quyết định đã ghi: {row.conductDecision.code} · {row.conductDecision.title} · {Math.abs(row.conductDecision.delta)} điểm đã trừ{row.conductDecision.reversed ? " · Đã đảo quyết định" : ""}</p>
              ) : row.status === "ASSIGNED" && row.conductGuidance.reportedRole && row.conductSubjectName ? (
                <ConductDecisionForm key={row.handlingIssueKey} caseId={row.id} name={row.conductSubjectName} role={row.conductGuidance.reportedRole}
                  suggestedCodes={row.conductGuidance.rules.map(({ code }) => code)} refresh={refetch} />
              ) : row.status === "ASSIGNED" && !row.bookingId ? (
                <p>Báo cáo cấp chuyến không xác định sẵn người liên quan. Xác minh và phản hồi trong hồ sơ này.</p>
              ) : null}
              {row.subjectTripId ? (
                <Link
                  className="font-medium text-brand-700 underline"
                  href={`/violations?${new URLSearchParams({ tripId: row.subjectTripId, ...(row.bookingId ? { bookingId: row.bookingId } : {}) })}`}
                  target="_blank"
                  rel="noopener"
                >
                  Mở sổ điểm của chuyến để xem xét quyết định
                </Link>
              ) : null}
            </section>
          ) : null}
          {canReviewConduct && row.status === "ASSIGNED" && row.conductSubjectId && row.conductSubjectStatus ? (
            <AccountLockPanel userId={row.conductSubjectId} userStatus={row.conductSubjectStatus} onStatusChange={() => void refetch().catch(() => undefined)} />
          ) : null}
          {row.status === "ASSIGNED" && row.assignedAdminId === userId ? (
            <>
              <details className="space-y-3 rounded-2xl border border-line bg-white p-5">
                <summary className="cursor-pointer font-semibold">
                  Đổi loại hoặc chuyển hồ sơ
                </summary>
                <form
                  className="space-y-2 pt-2"
                  onSubmit={(event) => {
                    event.preventDefault();
                    void update(() =>
                      reclassify({
                        variables: { id, issue: newIssue, reason: reason.trim() },
                      }),
                    )
                      .then(() => {
                        setNewIssue("");
                        setReason("");
                      })
                      .catch(() => undefined);
                  }}
                >
                  <select
                    className={`${field} block w-full`}
                    aria-label="Loại xử lý mới"
                    value={newIssue}
                    onChange={(event) => setNewIssue(event.target.value)}
                  >
                    <option value="">Chọn loại xử lý mới</option>
                    {catalog?.issues
                      .filter(
                        (issue) =>
                          issue.enabled &&
                          issue.key !== row.handlingIssueKey &&
                          (!row.tripId || issue.tripWide),
                      )
                      .map((issue) => (
                        <option key={issue.key} value={issue.key}>
                          {issue.label}
                        </option>
                      ))}
                  </select>
                  <input
                    className={`${field} block w-full`}
                    aria-label="Lý do đổi loại"
                    placeholder="Lý do đổi loại"
                    value={reason}
                    onChange={(event) => setReason(event.target.value)}
                  />
                  <button
                    className={button}
                    disabled={!newIssue || !reason.trim() || classifyState.loading}
                  >
                    Đổi loại xử lý
                  </button>
                  {classifyState.error ? (
                    <p role="alert">Chưa đổi được loại xử lý.</p>
                  ) : null}
                </form>
                <form
                  className="space-y-2"
                  onSubmit={(event) => {
                    event.preventDefault();
                    void update(() =>
                      reassign({ variables: { id, adminId: newAdmin.trim() } }),
                    ).catch(() => undefined);
                  }}
                >
                  <select
                    className={`${field} block w-full`}
                    aria-label="Quản trị viên nhận hồ sơ"
                    value={newAdmin}
                    onChange={(event) => setNewAdmin(event.target.value)}
                  >
                    <option value="">Chọn người nhận hồ sơ</option>
                    {admins
                      .filter((admin) => admin.id !== userId)
                      .map((admin) => (
                        <option key={admin.id} value={admin.id}>
                          {admin.name}
                        </option>
                      ))}
                  </select>
                  <button
                    className={button}
                    disabled={!newAdmin.trim() || reassignState.loading}
                  >
                    Chuyển hồ sơ
                  </button>
                  {reassignState.error ? (
                    <p role="alert">Chưa chuyển được hồ sơ.</p>
                  ) : null}
                </form>
              </details>
              <ResultForm onPublish={(response, internalNote) =>
                update(() => publish({ variables: { id, response, internalNote } }))
              } />
            </>
          ) : null}
          <section className="space-y-3 rounded-2xl border border-line bg-white p-5">
            <h3 className="font-semibold">Lịch sử xử lý</h3>
            {row.history.length ? (
              row.history.map((event, index) => (
                <div
                  className="space-y-1 border-t border-line pt-3"
                  key={`${event.createdAt}:${index}`}
                >
                  <p className="font-semibold">
                    {eventNames[event.kind] ?? event.kind} · {date(event.createdAt)}
                    {event.actorId && <span className="block break-all text-xs font-normal text-muted">{admins.find(a => a.id === event.actorId)?.name ?? event.actorId}</span>}
                  </p>
                  {event.response ? (
                    <p className="whitespace-pre-wrap">
                      Phản hồi: {event.response}
                    </p>
                  ) : null}
                  {event.internalNote ? (
                    <p className="whitespace-pre-wrap">
                      Nội bộ: {event.internalNote}
                    </p>
                  ) : null}
                </div>
              ))
            ) : (
              <p>Chưa có thao tác xử lý.</p>
            )}
          </section>
        </div>
      </div>
    </article>
  );
}
