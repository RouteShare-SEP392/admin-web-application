import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";

const field = "mt-1 block w-full rounded-lg border border-line bg-white p-3 font-normal";

export function ResultForm({ conversation = false, onPublish }: {
  conversation?: boolean;
  onPublish: (response: string, internalNote: string | null) => Promise<unknown>;
}) {
  const [response, setResponse] = useState("");
  const [note, setNote] = useState("");
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [saved, setSaved] = useState(false);
  const limit = conversation ? 500 : 2000;

  async function submit() {
    if (!response.trim() || busy || saved) return;
    setBusy(true);
    try {
      await onPublish(response.trim(), note.trim() || null);
      setSaved(true);
      setFeedback("Đã công bố kết quả. Tải lại để xem trạng thái mới nhất.");
    } catch {
      setFeedback("Chưa xác nhận được kết quả. Kiểm tra trạng thái hồ sơ trước khi thử lại.");
    } finally {
      setPreview(false);
      setBusy(false);
    }
  }

  return <section className="space-y-3 rounded-2xl border border-line bg-white p-5">
    <h3 className="font-semibold">Trả lời người gửi</h3>
    <p className="text-sm text-muted">{conversation
      ? "Phản hồi sẽ xuất hiện trong hộp thư và có thể hiện trên màn hình khóa. Không ghi thông tin riêng tư."
      : "Người gửi sẽ nhận thông báo và xem phản hồi trong yêu cầu hỗ trợ."}</p>
    <label className="block font-medium">Phản hồi gửi người dùng
      <textarea className={field} rows={4} maxLength={limit} disabled={busy || saved} value={response}
        placeholder="Nêu kết quả xử lý và bước tiếp theo nếu có." onChange={e => setResponse(e.target.value)} />
    </label>
    <label className="block font-medium">Ghi chú nội bộ (không gửi)
      <textarea className={field} rows={3} maxLength={2000} disabled={busy || saved}
        value={note} onChange={e => setNote(e.target.value)} />
    </label>
    <Button disabled={!response.trim() || busy || saved} onClick={() => setPreview(true)}>Xem trước phản hồi</Button>
    {feedback && <p role="status">{feedback}</p>}
    {preview && <ConfirmationDialog title="Xác nhận công bố kết quả" busy={busy} onClose={() => setPreview(false)}>
      <p>Người gửi sẽ thấy nội dung dưới đây. Hồ sơ sẽ chuyển sang “Đã có kết quả”. Thao tác này không trừ điểm.</p>
      <p className="whitespace-pre-wrap break-words rounded-lg bg-gray-50 p-3">{response.trim()}</p>
      <div className="flex flex-wrap gap-3">
        <Button disabled={busy} onClick={() => void submit()}>{busy ? "Đang gửi…" : "Công bố kết quả"}</Button>
        <Button variant="secondary" disabled={busy} onClick={() => setPreview(false)}>Sửa phản hồi</Button>
      </div>
    </ConfirmationDialog>}
  </section>;
}
