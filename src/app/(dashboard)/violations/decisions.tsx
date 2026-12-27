"use client";

import { gql, type TypedDocumentNode } from "@apollo/client";
import { skipToken, useMutation, useQuery } from "@apollo/client/react";
import Link from "next/link";
import { useState } from "react";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { Card, EmptyState, ErrorState } from "@/components/ui/misc";
import { ACCOUNT_CONDUCT, CONDUCT_CATALOG, type ConductRole as Role, type ConductDecision as Decision } from "@/lib/account-conduct";
import { TRIP_STATUS } from "@/lib/labels";
import type { TripStatus } from "@/lib/types";
import { formatDateTime } from "@/lib/utils";

type Subject = { userId: string; name: string; role: Role; bookingId?: string };
type Deduction = { expectedVersion: number; userId: string; role: Role; tripId: string; bookingId?: string; code: string; reason: string };
type Booking = { id: string; bookingCode: string; passengerId: string; passengerName: string; status: string };

const TRIP: TypedDocumentNode<{ adminTrip: { id: string; status: string; departureTime: string; driver: { id: string; fullName: string } } }, { id: string }> = gql`
  query ConductTrip($id: ID!) { adminTrip(id: $id) { id status departureTime driver { id fullName } } }
`;
const BOOKINGS: TypedDocumentNode<{ adminJourneyBookings: { items: Booking[]; total: number } }, { tripId: string; input: { page: number; pageSize: number } }> = gql`
  query ConductTripBookings($tripId: ID!, $input: AdminPageInput!) {
    adminJourneyBookings(tripId: $tripId, input: $input) { total items { id bookingCode passengerId passengerName status } }
  }
`;
type TripMatch = { tripId: string; status: TripStatus; departureTime: string; origin: string | null; destination: string | null; driverName: string; bookingId: string | null; bookingCode: string | null; passengerName: string | null };
const FIND_TRIPS: TypedDocumentNode<{ adminConductTrips: TripMatch[] }, { search: string }> = gql`
  query ConductTripSearch($search: String!) {
    adminConductTrips(search: $search) { tripId status departureTime origin destination driverName bookingId bookingCode passengerName }
  }
`;
const DEDUCT: TypedDocumentNode<{ adminDeductConduct: string }, { input: Deduction }> = gql`
  mutation RecordConductDeduction($input: DeductConductInput!) { adminDeductConduct(input: $input) }
`;
const REVERSE: TypedDocumentNode<{ adminReverseConduct: string }, { decisionId: string; reason: string }> = gql`
  mutation RecordConductReversal($decisionId: ID!, $reason: String!) { adminReverseConduct(decisionId: $decisionId, reason: $reason) }
`;

const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const PAGE_SIZE = 20;
const MATCH_LIMIT = 20;
const FIELD = "w-full rounded-lg border border-line bg-white px-3 py-2";
const roleLabel = (role: Role) => role === "DRIVER" ? "Tài xế" : "Hành khách";

export function ConductDecisions({ initialTripId, referenceBookingId }: { initialTripId: string; referenceBookingId: string }) {
  const [selected, setSelected] = useState(UUID.test(initialTripId)
    ? { tripId: initialTripId, bookingId: UUID.test(referenceBookingId) ? referenceBookingId : "" } : null);
  const [draft, setDraft] = useState("");
  const [search, setSearch] = useState("");
  const result = useQuery(FIND_TRIPS, search ? { variables: { search }, fetchPolicy: "network-only" } : skipToken);
  const matches = result.loading || result.error ? undefined : result.data?.adminConductTrips;

  return <div className="space-y-4">
    <Card className="space-y-3 p-5">
      <h2 className="font-semibold">Xử lý vi phạm theo chuyến</h2>
      <p className="text-sm text-muted">Chỉ ghi quyết định sau khi xác minh. Mỗi tài khoản, ở mỗi vai trò, chỉ ghi một quyết định trừ điểm cho một chuyến. Phản ánh, đánh giá hoặc cước chưa thu không tự động làm mất điểm.</p>
      <p className="text-sm">Nếu người dùng đã gửi yêu cầu, hãy <Link className="text-brand-700 underline" href="/support-cases">xử lý trong hồ sơ hỗ trợ</Link>: chuyến và người liên quan có sẵn ở đó.</p>
      {selected ? (
        <Button variant="secondary" onClick={() => setSelected(null)}>Tìm chuyến khác</Button>
      ) : (
        <form className="flex flex-wrap items-end gap-3" onSubmit={(event) => {
          event.preventDefault();
          const term = draft.trim();
          if (term === search) void result.refetch().catch(() => {});
          else setSearch(term);
        }}>
          <label className="min-w-0 flex-1 basis-64 text-sm">Mã đặt chỗ, tên hoặc số điện thoại
            <input className={FIELD} type="search" placeholder="Ví dụ: RS-DON002" value={draft} onChange={(event) => setDraft(event.target.value)} required minLength={2} maxLength={100} />
          </label>
          <Button type="submit" disabled={draft.trim().length < 2}>Tìm chuyến</Button>
        </form>
      )}
    </Card>
    {selected ? <TripSubjects key={`${selected.tripId}:${selected.bookingId}`} tripId={selected.tripId} referenceBookingId={selected.bookingId} /> : null}
    {!selected && search ? <Card className="p-5" aria-label="Kết quả tìm chuyến">
      {result.loading ? <p role="status">Đang tìm chuyến…</p> : null}
      {result.error ? <ErrorState error={result.error} onRetry={() => void result.refetch().catch(() => {})} /> : null}
      {matches?.length === 0 ? <EmptyState title="Không tìm thấy chuyến" description="Kiểm tra lại mã đặt chỗ, tên hoặc nhập đủ số điện thoại." /> : null}
      {matches?.length ? <>
        <p className="text-sm text-muted">{matches.length === MATCH_LIMIT ? `Hiện ${MATCH_LIMIT} kết quả đầu. Nhập mã đặt chỗ để tìm chính xác hơn.` : `${matches.length} kết quả`}</p>
        <ul className="mt-2 divide-y divide-line">
          {matches.map((match) => <li key={`${match.tripId}:${match.bookingId ?? ""}`} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div className="min-w-0 space-y-1 text-sm">
              <p className="font-medium break-words">{match.origin ?? "—"} → {match.destination ?? "—"}</p>
              <p className="flex flex-wrap items-center gap-2 text-muted">{formatDateTime(match.departureTime)} <StatusBadge meta={TRIP_STATUS[match.status]} /></p>
              <p className="break-words">Tài xế: {match.driverName}{match.bookingCode ? ` · Khách: ${match.passengerName} · ${match.bookingCode}` : ""}</p>
            </div>
            {match.status === "PUBLISHED" ? <span className="text-sm text-muted">Chuyến chưa chạy</span>
              : <Button variant="secondary" onClick={() => setSelected({ tripId: match.tripId, bookingId: match.bookingId ?? "" })}>Chọn chuyến</Button>}
          </li>)}
        </ul>
      </> : null}
    </Card> : null}
  </div>;
}

function TripSubjects({ tripId, referenceBookingId }: { tripId: string; referenceBookingId: string }) {
  const [bookingPage, setBookingPage] = useState(1);
  const [subject, setSubject] = useState<Subject | null>(null);
  const trip = useQuery(TRIP, { variables: { id: tripId }, fetchPolicy: "network-only" });
  const bookings = useQuery(BOOKINGS, trip.data?.adminTrip.id === tripId ? {
    variables: { tripId, input: { page: bookingPage, pageSize: PAGE_SIZE } }, fetchPolicy: "network-only",
  } : skipToken);
  if (trip.loading) return <p role="status">Đang tải chuyến…</p>;
  if (trip.error) return <ErrorState error={trip.error} onRetry={() => void trip.refetch().catch(() => {})} />;
  const record = trip.data?.adminTrip;
  if (!record) return <EmptyState title="Không tìm thấy chuyến" />;
  const page = bookings.loading || bookings.error ? undefined : bookings.data?.adminJourneyBookings;

  return <div className="space-y-4">
    <Card className="space-y-3 p-5">
      <h2 className="font-semibold">Chọn người cần xử lý</h2>
      {referenceBookingId ? <p className="text-sm text-muted">Lượt đặt cần đối chiếu được đánh dấu bên dưới. Kiểm tra đúng người trước khi chọn.</p> : null}
      <p className="text-sm">Khởi hành theo lịch: {formatDateTime(record.departureTime)}</p>
      <Link className="block text-sm text-brand-700 underline" href={`/trips/${tripId}`} target="_blank" rel="noopener">Mở chi tiết chuyến và mốc hành trình</Link>
      <Button variant="secondary" aria-pressed={subject?.role === "DRIVER"} onClick={() => setSubject({ userId: record.driver.id, name: record.driver.fullName, role: "DRIVER" })}>Tài xế: {record.driver.fullName}</Button>
      <div className="space-y-2">
        <h3 className="text-sm font-medium">Lượt đặt của hành khách</h3>
        {bookings.loading ? <p role="status">Đang tải lượt đặt…</p> : null}
        {bookings.error ? <ErrorState error={bookings.error} onRetry={() => void bookings.refetch().catch(() => {})} /> : null}
        {page?.items.length === 0 ? <p className="text-sm text-muted">Không có lượt đặt trên trang này.</p> : null}
        {page?.items.map((booking) => {
          const ineligible = ["PENDING", "REJECTED", "EXPIRED"].includes(booking.status);
          return <div key={booking.id} className="flex flex-wrap items-center gap-2">
            <Button disabled={ineligible} variant="secondary" aria-pressed={subject?.bookingId === booking.id} onClick={() => setSubject({ userId: booking.passengerId, name: booking.passengerName, role: "PASSENGER", bookingId: booking.id })}>
              {booking.passengerName} · {booking.bookingCode}
            </Button>
            {referenceBookingId === booking.id ? <span className="text-sm font-medium text-brand-700">Lượt đặt đang đối chiếu</span> : null}
            {ineligible ? <span className="text-sm text-muted">Lượt đặt không đủ điều kiện</span> : null}
          </div>;
        })}
        {page && page.total > PAGE_SIZE ? <div className="flex gap-2">
          <Button variant="secondary" disabled={bookingPage === 1} onClick={() => setBookingPage(bookingPage - 1)}>Trước</Button>
          <Button variant="secondary" disabled={bookingPage * PAGE_SIZE >= page.total} onClick={() => setBookingPage(bookingPage + 1)}>Sau</Button>
        </div> : null}
      </div>
    </Card>
    {subject ? <DecisionLedger key={subject.bookingId ?? subject.userId} subject={subject} tripId={tripId} tripPublished={record.status === "PUBLISHED"} /> : null}
  </div>;
}

function DecisionLedger({ subject, tripId, tripPublished }: { subject: Subject; tripId: string; tripPublished: boolean }) {
  const [page, setPage] = useState(1);
  const [code, setCode] = useState("");
  const [reason, setReason] = useState("");
  const [confirmation, setConfirmation] = useState<{ kind: "deduct" } | { kind: "reverse"; decision: Decision } | null>(null);
  const [reversalReason, setReversalReason] = useState("");
  const [feedback, setFeedback] = useState("");
  const [refreshRequired, setRefreshRequired] = useState(false);
  const [saving, setSaving] = useState(false);
  const history = useQuery(ACCOUNT_CONDUCT, { variables: { userId: subject.userId, role: subject.role, page }, fetchPolicy: "network-only" });
  const catalog = useQuery(CONDUCT_CATALOG, { fetchPolicy: "no-cache" });
  const [deduct] = useMutation(DEDUCT);
  const [reverse] = useMutation(REVERSE);
  const ledger = history.loading || history.error ? undefined : history.data?.adminAccountConduct;
  const topics = (catalog.error ? [] : catalog.data?.adminConductCatalog ?? [])
    .map((item) => ({ ...item, rules: item.rules.filter(({ role }) => role === subject.role || role === "BOTH") }))
    .filter((item) => item.rules.length > 0);
  const rule = topics.flatMap((item) => item.rules).find((item) => item.code === code);
  const alreadyRecorded = ledger?.items.some((item) => item.tripId === tripId && item.delta < 0);
  const canDeduct = topics.length > 0 && !catalog.loading && !!ledger && ledger.balance > 0 && !tripPublished && !alreadyRecorded && !refreshRequired;

  async function submitDecision() {
    if (!confirmation || saving || refreshRequired) return;
    setSaving(true);
    setFeedback("");
    try {
      if (confirmation.kind === "deduct") {
        if (!canDeduct || !rule || !reason.trim()) return;
        const result = await deduct({ variables: { input: { userId: subject.userId, role: subject.role, tripId, bookingId: subject.bookingId, code, expectedVersion: rule.version, reason: reason.trim() } } });
        if (!result.data?.adminDeductConduct) throw new Error();
        setCode("");
        setReason("");
      } else {
        if (!reversalReason.trim()) return;
        const result = await reverse({ variables: { decisionId: confirmation.decision.id, reason: reversalReason.trim() } });
        if (!result.data?.adminReverseConduct) throw new Error();
      }
      setFeedback("Đã ghi quyết định vào sổ điểm.");
    } catch {
      setFeedback("Chưa xác nhận được quyết định. Kiểm tra lại sổ điểm trước khi thao tác lại.");
      setRefreshRequired(true);
      return;
    } finally {
      setConfirmation(null);
      setSaving(false);
    }
    setRefreshRequired(true);
    try {
      await history.refetch();
      setRefreshRequired(false);
    } catch {
      setFeedback("Đã ghi quyết định, nhưng chưa tải lại được sổ điểm.");
    }
  }

  return <Card className="space-y-4 p-5">
    <h2 className="font-semibold">{subject.name} · {roleLabel(subject.role)}</h2>
    {history.loading ? <p role="status">Đang tải sổ điểm…</p> : null}
    {history.error ? <ErrorState error={history.error} onRetry={() => void history.refetch().then(() => setRefreshRequired(false)).catch(() => {})} /> : null}
    {feedback ? <p role="status">{feedback}</p> : null}
    {refreshRequired ? <Button variant="secondary" onClick={() => void history.refetch().then(() => { setRefreshRequired(false); setFeedback("Đã tải lại sổ điểm."); }).catch(() => {})}>Tải lại sổ điểm</Button> : null}
    {ledger ? <>
      <p>Điểm tháng này: <strong>{ledger.balance}/12</strong></p>
      <p className="text-sm text-muted">Về 12 điểm đầu tháng theo giờ Việt Nam. Hồ sơ giữ lịch sử mọi tháng.</p>
      <Link className="text-sm text-brand-700 underline" href={`/users/${subject.userId}#conduct-history`}>Xem lịch sử trong hồ sơ người dùng</Link>
      <form className="space-y-3 rounded-lg border border-line p-4" onSubmit={(event) => { event.preventDefault(); if (canDeduct && rule && reason.trim()) setConfirmation({ kind: "deduct" }); }}>
        <h3 className="font-medium">Ghi quyết định trừ điểm</h3>
        {catalog.loading ? <p role="status">Đang tải danh mục vi phạm…</p> : null}
        {catalog.error ? <ErrorState error={catalog.error} onRetry={() => void catalog.refetch().catch(() => {})} /> : null}
        {!catalog.loading && !catalog.error && topics.length === 0 ? <p className="text-sm text-muted">Chưa có mã áp dụng cho vai trò này.</p> : null}
        {tripPublished ? <p className="text-sm text-muted">Chuyến đang ở trạng thái đã đăng, chưa đủ điều kiện xử lý.</p> : null}
        {alreadyRecorded ? <p className="text-sm text-muted">Tài khoản đã có quyết định cho chuyến này ở vai trò đã chọn.</p> : null}
        {ledger.balance === 0 ? <p className="text-sm text-muted">Tài khoản đã hết điểm ở vai trò này.</p> : null}
        <fieldset disabled={!canDeduct || saving} className="space-y-3">
          <legend className="text-sm font-medium">Chọn một vi phạm</legend>
          {topics.map(({ id, label, rules }) => (
            <section key={id} className="space-y-2 rounded-lg border border-line p-3">
              <h4 className="text-sm font-medium">{label}</h4>
              {rules.map((item) => (
                <label key={item.code} className="flex items-start gap-3 rounded-md bg-gray-50 p-3 text-sm">
                  <input type="radio" name="conduct-rule" value={item.code} checked={code === item.code} onChange={() => setCode(item.code)} required className="mt-1" />
                  <span className="min-w-0 flex-1 break-words"><span className="font-mono text-xs text-muted">{item.code} · </span>{item.title}</span>
                  <span className="shrink-0 font-medium">−{item.points} điểm</span>
                </label>
              ))}
            </section>
          ))}
          {rule ? <p className="rounded-lg bg-gray-50 p-3 text-sm leading-6 text-muted"><strong>Cách xác minh: </strong>{rule.guidance}</p> : null}
          <label className="block text-sm">Lý do và căn cứ đã xác minh
            <textarea className={FIELD} rows={3} maxLength={1000} required value={reason} onChange={(event) => setReason(event.target.value)} />
          </label>
          <Button type="submit" disabled={!canDeduct || !rule || !reason.trim()}>Xem lại quyết định</Button>
        </fieldset>
      </form>
      <h3 className="font-medium">Lịch sử quyết định theo vai trò</h3>
      {!ledger.items.length ? <p className="text-sm text-muted">Chưa có quyết định.</p> : null}
      {ledger.items.map((decision) => <article key={decision.id} className="space-y-2 rounded-lg border border-line p-4 text-sm">
        <p className="font-medium">{decision.topicLabel ?? "Chưa phân nhóm"} · {decision.code} · {decision.title} · {decision.delta > 0 ? "Quyết định đảo" : `−${Math.abs(decision.delta)} điểm`}</p>
        <p>{formatDateTime(decision.createdAt)} · <Link className="text-brand-700 underline" href={`/trips/${decision.tripId}`}>Chuyến liên quan</Link></p>
        <p className="whitespace-pre-wrap break-words">{decision.reason}</p>
        {decision.reversedBy ? <p>Đã đảo quyết định</p> : null}
        {decision.delta < 0 && !decision.reversedBy ? <Button variant="secondary" disabled={refreshRequired || saving} onClick={() => { setReversalReason(""); setConfirmation({ kind: "reverse", decision }); }}>Xét hoàn điểm</Button> : null}
      </article>)}
      <div className="flex gap-2">
        <Button variant="secondary" disabled={page === 1} onClick={() => setPage(page - 1)}>Trước</Button>
        <Button variant="secondary" disabled={!ledger.hasMore} onClick={() => setPage(page + 1)}>Sau</Button>
      </div>
    </> : null}
    {confirmation ? <ConfirmationDialog title={confirmation.kind === "deduct" ? "Xác nhận trừ điểm" : "Xác nhận hoàn điểm"} busy={saving} onClose={() => setConfirmation(null)}>
      <p className="font-medium">{subject.name} · {roleLabel(subject.role)}</p>
      {confirmation.kind === "deduct" && rule && ledger ? <>
        <p>{rule.code} · {rule.title}. Mức trừ chuẩn: {rule.points} điểm.</p>
        <p>Trừ dự kiến: {Math.min(ledger.balance, rule.points)} điểm ({ledger.balance} → {Math.max(0, ledger.balance - rule.points)}). Hệ thống tính lại theo số dư lúc ghi.</p>
        <p className="whitespace-pre-wrap break-words">Lý do hiển thị cho người bị trừ điểm: {reason.trim()}</p>
      </> : null}
      {confirmation.kind === "reverse" ? <>
        <p>Đảo quyết định {confirmation.decision.code}. Chỉ quyết định trừ điểm của tháng hiện tại mới làm thay đổi điểm tháng này. Quyết định gốc vẫn được lưu.</p>
        <label className="block text-sm">Lý do hoàn điểm
          <textarea className={FIELD} rows={3} maxLength={1000} value={reversalReason} onChange={(event) => setReversalReason(event.target.value)} disabled={saving} />
        </label>
      </> : null}
      <Button disabled={saving || (confirmation.kind === "reverse" ? !reversalReason.trim() : !canDeduct || !rule || !reason.trim())} onClick={() => void submitDecision()}>{saving ? "Đang ghi…" : "Xác nhận ghi quyết định"}</Button>
    </ConfirmationDialog> : null}
  </Card>;
}
