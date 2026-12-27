"use client";

import { useMutation, useQuery } from "@apollo/client/react";
import { Clock3, Lock, LockOpen } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ReasonDialog } from "@/components/ui/dialog";
import { Card, CardHeader, ErrorState } from "@/components/ui/misc";
import { useToast } from "@/components/ui/toast";
import {
  ACCOUNT_LOCKS,
  END_ACCOUNT_LOCK,
  REQUEST_ACCOUNT_LOCK,
  remainingWork,
  type AccountLock,
} from "@/lib/account-lock";
import type { UserStatus } from "@/lib/types";
import { errorMessage, formatDateTime } from "@/lib/utils";

const PENDING_POLL_MS = 30_000;

const HISTORY_RESULT = {
  PENDING: "Đang chờ khoá",
  LOCKED: "Đang bị khoá",
  CANCELLED: "Đã huỷ lệnh khoá",
  UNLOCKED: "Đã mở khoá",
} as const;

/** Khoá, huỷ lệnh khoá, mở khoá và lịch sử khoá của một tài khoản. */
export function AccountLockPanel({
  userId,
  userStatus,
  onStatusChange,
}: {
  userId: string;
  userStatus: UserStatus;
  onStatusChange: () => void;
}) {
  const notify = useToast();
  const [dialog, setDialog] = useState<"lock" | "end" | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const query = useQuery(ACCOUNT_LOCKS, { variables: { userId }, fetchPolicy: "network-only" });
  const [requestLock, requesting] = useMutation(REQUEST_ACCOUNT_LOCK);
  const [endLock, ending] = useMutation(END_ACCOUNT_LOCK);

  const locks = query.data?.adminAccountLocks;
  const work = query.data?.adminAccountLockObligations;
  const current = locks?.find((lock) => lock.state === "PENDING" || lock.state === "LOCKED");
  const past = locks?.filter((lock) => lock !== current) ?? [];
  const remaining = work ? remainingWork(work) : [];
  const pending = current?.state === "PENDING";

  const { startPolling, stopPolling } = query;
  useEffect(() => {
    if (!pending) return;
    startPolling(PENDING_POLL_MS);
    return stopPolling;
  }, [pending, startPolling, stopPolling]);

  // Lệnh chờ có thể tự chuyển thành khoá: tải lại nhãn trạng thái ở đầu trang.
  const seenState = useRef(current?.state);
  useEffect(() => {
    if (seenState.current === "PENDING" && current?.state === "LOCKED") onStatusChange();
    seenState.current = current?.state;
  }, [current?.state, onStatusChange]);

  function open(next: "lock" | "end") {
    setFailure(null);
    setDialog(next);
    // Số chuyến có thể đã đổi từ lúc mở trang.
    void query.refetch().catch(() => undefined);
  }

  async function submit(reason: string) {
    setFailure(null);
    try {
      let saved: AccountLock | undefined;
      if (dialog === "lock") {
        saved = (await requestLock({ variables: { input: { userId, reason } } })).data?.adminRequestAccountLock;
      } else if (current) {
        saved = (await endLock({ variables: { input: { lockId: current.id, reason } } })).data?.adminEndAccountLock;
      }
      if (saved) {
        notify(
          {
            PENDING: "Đã đặt lệnh khoá. Tài khoản sẽ tự khoá khi xong các việc còn lại.",
            LOCKED: "Đã khoá tài khoản.",
            CANCELLED: "Đã huỷ lệnh khoá.",
            UNLOCKED: "Đã mở khoá tài khoản.",
          }[saved.state],
        );
      }
      setDialog(null);
      onStatusChange();
    } catch (error) {
      setFailure(errorMessage(error));
    }
    await query.refetch().catch(() => undefined);
  }

  if (!query.data) {
    return (
      <Card className="mb-6">
        <CardHeader title="Khoá tài khoản" />
        {query.error ? (
          <ErrorState error={query.error} onRetry={() => void query.refetch().catch(() => undefined)} />
        ) : (
          <p role="status" className="px-4 py-3 text-sm text-muted">Đang tải trạng thái khoá…</p>
        )}
      </Card>
    );
  }

  return (
    <Card className="mb-6">
      <CardHeader
        title="Khoá tài khoản"
        action={
          current ? (
            <Button variant="secondary" onClick={() => open("end")}>
              <LockOpen className="size-4" aria-hidden />
              {pending ? "Huỷ lệnh khoá" : "Mở khoá tài khoản"}
            </Button>
          ) : userStatus === "ACTIVE" ? (
            <Button variant="danger" onClick={() => open("lock")}>
              <Lock className="size-4" aria-hidden />
              Khoá tài khoản
            </Button>
          ) : null
        }
      />
      <div className="space-y-3 px-4 py-4 text-sm">
        {current ? (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={pending ? "pending" : "bad"} icon={pending ? Clock3 : Lock}>
                {pending ? "Chờ khoá" : "Đang bị khoá"}
              </Badge>
              <span className="text-muted">
                {pending
                  ? `Đặt lệnh lúc ${formatDateTime(current.requestedAt)}`
                  : `Từ ${formatDateTime(current.lockedAt)}`}
                {current.requestedByName ? ` · ${current.requestedByName}` : ""}
              </span>
            </div>
            <p className="whitespace-pre-wrap break-words">Lý do: {current.reason}</p>
            <p className="text-muted">
              {pending
                ? `${remaining.length ? `Còn ${remaining.join(", ")}. ` : ""}Người dùng không thể tạo chuyến hoặc đặt chỗ mới. Tài khoản sẽ tự khoá khi xong các việc còn lại.`
                : "Người dùng vẫn đăng nhập được để xem lý do, rút tiền trong ví và liên hệ hỗ trợ."}
            </p>
          </>
        ) : (
          <p className="text-muted">
            {userStatus === "DEACTIVATED" ? "Tài khoản đã vô hiệu nên không cần khoá." : "Tài khoản không có lệnh khoá nào."}
          </p>
        )}

        {past.length ? (
          <details className="border-t border-line pt-3">
            <summary className="cursor-pointer font-medium">Lịch sử khoá ({past.length})</summary>
            <ul className="mt-3 space-y-3">
              {past.map((lock) => (
                <li key={lock.id} className="rounded-xl border border-line px-4 py-3">
                  <p className="font-medium">{HISTORY_RESULT[lock.state]}</p>
                  <p className="mt-1 break-words">Lý do khoá: {lock.reason}</p>
                  <p className="text-xs text-muted">
                    {formatDateTime(lock.requestedAt)}
                    {lock.requestedByName ? ` · ${lock.requestedByName}` : ""}
                  </p>
                  {lock.endReason ? (
                    <p className="mt-2 break-words">
                      {lock.state === "CANCELLED" ? "Lý do huỷ" : "Lý do mở khoá"}: {lock.endReason}
                    </p>
                  ) : null}
                  {lock.endedAt ? (
                    <p className="text-xs text-muted">
                      {formatDateTime(lock.endedAt)}
                      {lock.endedByName ? ` · ${lock.endedByName}` : ""}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          </details>
        ) : null}
      </div>

      <ReasonDialog
        open={dialog !== null}
        onClose={() => setDialog(null)}
        title={dialog === "lock" ? "Khoá tài khoản" : pending ? "Huỷ lệnh khoá" : "Mở khoá tài khoản"}
        description={
          dialog === "lock"
            ? remaining.length
              ? `Người dùng còn ${remaining.join(", ")}. Tài khoản sẽ ở trạng thái chờ khoá và tự khoá khi xong. Trong lúc chờ, không tạo chuyến hoặc đặt chỗ mới được.`
              : "Tài khoản sẽ bị khoá ngay. Người dùng vẫn rút được tiền trong ví."
            : "Người dùng sẽ tạo chuyến và đặt chỗ lại bình thường."
        }
        reasonLabel={dialog === "lock" ? "Lý do khoá (người dùng sẽ thấy)" : "Lý do (chỉ quản trị viên thấy)"}
        confirmLabel={dialog === "lock" ? "Khoá tài khoản" : pending ? "Huỷ lệnh khoá" : "Mở khoá"}
        danger={dialog === "lock"}
        busy={requesting.loading || ending.loading}
        error={failure}
        maxLength={500}
        onConfirm={(reason) => void submit(reason)}
      />
    </Card>
  );
}
