import { gql } from "@apollo/client";
import { useMutation } from "@apollo/client/react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { CONDUCT_ROLE_LABEL, type ConductRule, type ConductTopic } from "@/lib/account-conduct";

const SAVE = gql`mutation SaveConductRule($input: SaveConductRuleInput!) {
  saveConductRule(input: $input) { code version active }
}`;
const field = "mt-1 block w-full rounded-lg border border-line bg-white p-2";

export function RuleEditor({ topics, current, topicId, refresh }: {
  topics: ConductTopic[]; current?: ConductRule; topicId?: string; refresh: () => Promise<unknown>;
}) {
  const [save, { loading }] = useMutation(SAVE);
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [stale, setStale] = useState(false);
  if (!open) return <div className="flex flex-wrap items-center gap-3 p-3">
    <Button variant="secondary" onClick={() => { setOpen(true); setMessage(""); }}>
      {current ? "Sửa quy tắc và trạng thái" : "Tạo quy tắc"}
    </Button>
    <span role="status">{message}</span>
  </div>;
  return <form className="space-y-3 rounded-xl border border-line bg-white p-4 text-sm" onSubmit={async event => {
    event.preventDefault();
    if (loading || stale) return;
    const values = new FormData(event.currentTarget);
    const text = (name: string) => String(values.get(name) ?? "").trim();
    const input = { code: current?.code ?? text("code"), topicId: topicId ?? text("topicId"),
      role: current?.role ?? text("role"), points: Number(text("points")), active: text("active") === "yes",
      title: text("title"), guidance: text("guidance"), reason: text("reason"), expectedVersion: current?.version ?? 0 };
    const prefix = input.role === "BOTH" ? "S" : input.role[0];
    if (!input.code.startsWith(prefix)) return setMessage("Mã cho vai trò này phải bắt đầu bằng " + prefix + ".");
    if (!input.title || !input.guidance || !input.reason) return setMessage("Vui lòng nhập đủ nội dung và lý do.");
    try {
      await save({ variables: { input } });
    } catch {
      setMessage("Chưa xác nhận được thay đổi. Kiểm tra mã trùng hoặc tải lại danh mục để xem phiên bản mới nhất.");
      return;
    }
    setStale(true);
    setMessage("Đã lưu. Đang tải lại danh mục…");
    try { await refresh(); setOpen(false); setStale(false); setMessage("Đã lưu quy tắc."); }
    catch { setMessage("Đã lưu. Vui lòng tải lại trang để xem thay đổi."); }
  }}>
    <fieldset disabled={loading || stale} className="grid gap-3 sm:grid-cols-2">
      {current ? <p className="sm:col-span-2">{current.code} · {CONDUCT_ROLE_LABEL[current.role]} · Phiên bản {current.version}</p> : <>
        <label>Nhóm quy tắc<select className={field} name="topicId">{topics.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}</select></label>
        <label>Vai trò<select className={field} name="role"><option value="DRIVER">Tài xế (D)</option><option value="PASSENGER">Hành khách (P)</option><option value="BOTH">Cả hai (S)</option></select></label>
        <label>Mã gồm chữ và hai số<input className={field} name="code" placeholder="D07" required pattern="[PDS][0-9]{2}" maxLength={3}/></label>
      </>}
      <label>Tên quy tắc<input className={field} name="title" required maxLength={150} defaultValue={current?.title}/></label>
      <label>Mức trừ (1–4 điểm)<input className={field} name="points" type="number" min={1} max={4} required defaultValue={current?.points}/></label>
      <label>Trạng thái<select className={field} name="active" defaultValue={current?.active === false ? "no" : "yes"}><option value="yes">Áp dụng</option><option value="no">Ngừng áp dụng</option></select></label>
      <label className="sm:col-span-2">Hướng dẫn xác minh<textarea className={field} name="guidance" required maxLength={2000} rows={4} defaultValue={current?.guidance}/></label>
      <label className="sm:col-span-2">Lý do thay đổi<input className={field} name="reason" required maxLength={500}/></label>
      <p className="sm:col-span-2">Chỉ áp dụng cho quyết định mới. Lịch sử điểm giữ nguyên.</p>
      <Button type="submit">Lưu quy tắc</Button>
      <Button type="button" variant="secondary" onClick={() => {setOpen(false); setMessage("");}}>Hủy</Button>
    </fieldset>
    <p role="status">{message}</p>
  </form>;
}
