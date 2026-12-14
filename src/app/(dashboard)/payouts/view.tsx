"use client";

import { gql } from "@apollo/client";
import { useQuery } from "@apollo/client/react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, EmptyState, ErrorState, PageHeader, TableSkeleton } from "@/components/ui/misc";

const AUDIT = gql`query AdminWalletAudit($page: Int!, $exceptionsOnly: Boolean!, $reference: String!) {
  adminWalletAudit(page: $page, exceptionsOnly: $exceptionsOnly, reference: $reference) {
    id driverId kind status amount reference createdAt transactionCode refundedAt availableVnd
  }
}`;

type Entry = { id: string; driverId: string; kind: string; status: string; amount: string; reference: string; createdAt: string; transactionCode: string; refundedAt: string | null; availableVnd: string | null };
const labels: Record<string, string> = {
  TOPUP: "Nạp ví", TOPUP_TRANSFER: "Khoản chuyển cần kiểm tra", WITHDRAWAL: "Rút ví",
  LEGACY_TRANSFER: "Chuyển số dư phí cũ",
  CREDITED: "Đã ghi có", RECONCILIATION: "Cần đối soát", CHECKOUT_UNAVAILABLE: "Chưa có liên kết thanh toán",
  PENDING_PAYMENT: "Chờ thanh toán", QUEUED: "Đang chờ xử lý", PROCESSING: "Đang xử lý / đối soát",
  SUCCEEDED: "Thành công", FAILED: "Thất bại", PAID: "Nhà cung cấp đã báo thanh toán",
  CANCELLED: "Đã hủy", EXPIRED: "Hết hạn", PENDING: "Đang chờ",
};
const money = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" });
const dateTime = (value: string) => new Date(value).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
const referenceLabels: Record<string, string> = {
  TOPUP: "Mã đơn payOS", WITHDRAWAL: "Tham chiếu lệnh rút payOS",
  TOPUP_TRANSFER: "Tham chiếu khoản chuyển từ payOS", LEGACY_TRANSFER: "Tham chiếu đối soát số dư cũ",
};
const withdrawalLabels: Record<string, string> = {
  QUEUED: "Đang giữ tiền · Chưa chuyển",
  PROCESSING: "Đang xử lý · Chưa xác nhận đã chuyển",
  SUCCEEDED: "Đã chuyển thành công",
};

export function PayoutsView({ initialReference }: { initialReference: string }) {
  const [page, setPage] = useState(1);
  const [exceptionsOnly, setExceptionsOnly] = useState(false);
  const [draft, setDraft] = useState(initialReference);
  const [reference, setReference] = useState(initialReference);
  const query = useQuery<{ adminWalletAudit: Entry[] }>(AUDIT, {
    variables: { page, exceptionsOnly, reference }, fetchPolicy: "network-only",
  });
  const rows = query.data?.adminWalletAudit ?? [];

  return <>
    <PageHeader title="Giao dịch ví & Đối soát" />
    <Card className="space-y-4 p-4">
      <form className="flex flex-wrap items-center gap-3" onSubmit={(event) => {
        event.preventDefault();
        setPage(1);
        setReference(draft.trim());
      }}>
        <label>
          <span className="sr-only">Mã giao dịch hoặc tài xế</span>
          <input className="rounded-md border border-line p-2" maxLength={150} value={draft}
            onChange={(event) => setDraft(event.target.value)} placeholder="Mã giao dịch hoặc tài xế" />
        </label>
        <Button type="submit">Tìm</Button>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={exceptionsOnly} onChange={(event) => {
            setExceptionsOnly(event.target.checked);
            setPage(1);
          }} />
          Chỉ mục chờ xử lý / cần đối soát
        </label>
      </form>
      <p className="text-sm text-muted">Nhập mã nạp (ví dụ NV-01) hoặc mã rút (ví dụ RV-01) ghi trong lịch sử Ví của tài xế. Khi kiểm tra trên payOS, dùng mã đơn hoặc tham chiếu ở cột bên cạnh.</p>
      <p className="text-sm text-muted">Số tiền của lệnh rút đang chờ là số tiền yêu cầu. Số dư trong bảng là số dư hiện tại, có thể khác số dư lúc tạo lệnh.</p>
      {query.loading ? <TableSkeleton /> : query.error ? <ErrorState error={query.error} onRetry={() => void query.refetch()} /> : rows.length === 0 ?
        <EmptyState title="Không có giao dịch phù hợp" /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead><tr>{["Ngày giờ giao dịch", "Loại", "Trạng thái", "Số tiền", "Số dư khả dụng hiện tại", "Mã RouteShare", "Tham chiếu đối soát", "Tài xế"].map((heading) => (
                <th key={heading} scope="col" className="p-2">{heading}</th>
              ))}</tr></thead>
              <tbody>{rows.map((row) => <tr key={row.id} className="border-t border-line">
                <td className="p-2">{dateTime(row.createdAt)}</td>
                <td className="p-2">{labels[row.kind] ?? row.kind}</td>
                <td className="p-2">
                  {(row.kind === "WITHDRAWAL" ? withdrawalLabels[row.status] : undefined) ?? labels[row.status] ?? row.status}
                  {row.refundedAt ? <div>Đã hoàn xu: {dateTime(row.refundedAt)}</div> :
                    row.kind === "WITHDRAWAL" && row.status === "FAILED" ? <div>Cần kiểm tra hoàn xu</div> : null}
                </td>
                <td className="p-2">{money.format(BigInt(row.amount))}</td>
                <td className="p-2">{row.availableVnd == null ? "—" : money.format(BigInt(row.availableVnd))}</td>
                <td className="p-2 font-mono">{row.transactionCode}</td>
                <td className="p-2"><div>{referenceLabels[row.kind]}</div><div className="font-mono">{row.reference}</div></td>
                <td className="p-2 font-mono">{row.driverId}</td>
              </tr>)}</tbody>
            </table>
          </div>
        )}
      <div className="flex items-center gap-3">
        <Button disabled={query.loading || page === 1} onClick={() => setPage(page - 1)}>Trang trước</Button>
        <span>Trang {page}</span>
        <Button disabled={query.loading || rows.length < 30 || page >= 10000} onClick={() => setPage(page + 1)}>Trang sau</Button>
      </div>
    </Card>
  </>;
}
