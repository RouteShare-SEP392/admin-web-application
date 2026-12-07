"use client";

import { gql, type TypedDocumentNode } from "@apollo/client";
import { useMutation, useQuery } from "@apollo/client/react";
import { useState } from "react";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { Button } from "@/components/ui/button";
import { CONDUCT_CATALOG, CONDUCT_ROLE_LABEL, type ConductRole } from "@/lib/account-conduct";

const DEDUCT_CASE: TypedDocumentNode<
  { adminDeductSupportCaseConduct: string }, { caseId: string; version: number; code: string; reason: string }
> = gql`
  mutation AdminDeductSupportCaseConduct($caseId: ID!, $version: Int!, $code: String!, $reason: String!) {
    adminDeductSupportCaseConduct(caseId: $caseId, expectedVersion: $version, code: $code, reason: $reason)
  }
`;

export function ConductDecisionForm({ caseId, name, role, suggestedCodes, refresh }: {
  caseId: string;
  name: string;
  role: ConductRole;
  suggestedCodes: string[];
  refresh: () => Promise<unknown>;
}) {
  const { data, loading, error, refetch } = useQuery(CONDUCT_CATALOG, { fetchPolicy: "no-cache" });
  const [deduct] = useMutation(DEDUCT_CASE);
  const [code, setCode] = useState("");
  const [reason, setReason] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [feedback, setFeedback] = useState("");
  const topics = (data?.adminConductCatalog ?? []).map((topic) => ({
    ...topic, rules: topic.rules.filter((rule) => rule.role === role || rule.role === "BOTH"),
  })).filter((topic) => topic.rules.length);
  const rule = topics.flatMap((topic) => topic.rules).find((option) => option.code === code);

  async function submit() {
    if (!rule || !reason.trim() || busy || saved) return;
    setBusy(true);
    setFeedback("");
    try {
      const result = await deduct({ variables: { caseId, version: rule.version, code: rule.code, reason: reason.trim() } });
      if (!result.data?.adminDeductSupportCaseConduct) throw new Error("Missing decision ID");
      setSaved(true);
      await refresh();
    } catch {
      setFeedback("Chưa tải được kết quả trừ điểm. Tải lại hồ sơ để kiểm tra quyết định, quyền xử lý hoặc điểm còn lại.");
    } finally {
      setConfirming(false);
      setBusy(false);
    }
  }

  if (loading) return <p role="status">Đang tải danh mục vi phạm…</p>;
  if (error) return <Button type="button" variant="secondary" onClick={() => void refetch().catch(() => {})}>Tải lại danh mục vi phạm</Button>;
  return (
    <div className="space-y-3 border-t border-line pt-4">
      <h4 className="font-semibold">Ghi quyết định trừ điểm</h4>
      <p>Người được xem xét: <strong>{name} · {CONDUCT_ROLE_LABEL[role]}</strong></p>
      <form className="space-y-3" onSubmit={(event) => {
        event.preventDefault();
        if (rule && reason.trim() && !saved && !feedback) setConfirming(true);
      }}>
        <fieldset className="space-y-3" disabled={busy || saved || !!feedback}>
          <label className="block">
            Mã vi phạm đã xác minh
            <select className="mt-1 block w-full rounded-lg border border-line p-2" value={code} onChange={(event) => setCode(event.target.value)} required>
              <option value="">Chọn mã vi phạm</option>
              {topics.map((topic) => <optgroup key={topic.id} label={topic.label}>
                {topic.rules.map((option) => <option key={option.code} value={option.code}>
                  {option.code} · {option.title} · {option.points} điểm{suggestedCodes.includes(option.code) ? " (Gợi ý)" : ""}
                </option>)}
              </optgroup>)}
            </select>
          </label>
          {rule && <p>{rule.guidance}</p>}
          <label className="block">
            Lý do hiển thị cho người bị trừ điểm
            <textarea className="mt-1 block w-full rounded-lg border border-line p-2" rows={3} value={reason} onChange={(event) => setReason(event.target.value)} maxLength={1000} required />
          </label>
          <Button type="submit" disabled={!rule || !reason.trim()}>Xem lại quyết định</Button>
        </fieldset>
      </form>
      {feedback && <div role="alert">
        <p>{feedback}</p>
        <Button type="button" variant="secondary" onClick={() => void refresh().then(() => { if (!saved) setFeedback(""); }).catch(() => {})}>Tải lại hồ sơ</Button>
      </div>}
      {confirming && rule && <ConfirmationDialog title="Xác nhận trừ điểm" busy={busy} onClose={() => setConfirming(false)}>
        <p>{name} · {CONDUCT_ROLE_LABEL[role]}</p>
        <p>{rule.code} · {rule.title} · Mức trừ chuẩn: {rule.points} điểm. Điểm thực trừ không vượt số dư hiện tại.</p>
        <p className="whitespace-pre-wrap break-words">Lý do: {reason.trim()}</p>
        <Button disabled={busy} onClick={() => void submit()}>{busy ? "Đang ghi…" : "Xác nhận ghi quyết định"}</Button>
      </ConfirmationDialog>}
    </div>
  );
}
