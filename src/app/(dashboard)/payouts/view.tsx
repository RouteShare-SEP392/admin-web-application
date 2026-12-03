"use client";

import { gql } from "@apollo/client";
import { useQuery } from "@apollo/client/react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, EmptyState, ErrorState, PageHeader, TableSkeleton } from "@/components/ui/misc";

const AUDIT = gql`query AdminWalletAudit($page: Int!, $exceptionsOnly: Boolean!, $reference: String!) {
  adminWalletAudit(page: $page, exceptionsOnly: $exceptionsOnly, reference: $reference) {
    id driverId kind status amount reference createdAt
  }
}`;

type Entry = { id: string; driverId: string; kind: string; status: string; amount: string; reference: string; createdAt: string };
const labels: Record<string, string> = {
  TOPUP: "Nạp ví", TOPUP_TRANSFER: "Khoản chuyển cần kiểm tra", WITHDRAWAL: "Rút ví",
  LEGACY_TRANSFER: "Chuyển số dư ví phí cũ",
  CREDITED: "Đã ghi có", RECONCILIATION: "Cần đối soát", CHECKOUT_UNAVAILABLE: "Chưa có liên kết thanh toán",
  PENDING_PAYMENT: "Chờ thanh toán", QUEUED: "Đang chờ xử lý", PROCESSING: "Đang xử lý / đối soát",
  SUCCEEDED: "Thành công", FAILED: "Thất bại", PAID: "Nhà cung cấp đã báo thanh toán",
  CANCELLED: "Đã hủy", EXPIRED: "Hết hạn", PENDING: "Đang chờ",
};
const money = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" });

export function PayoutsView() {
  const [page, setPage] = useState(1);
  const [exceptionsOnly, setExceptionsOnly] = useState(false);
  const [draft, setDraft] = useState("");
  const [reference, setReference] = useState("");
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
      <p className="text-sm text-muted">Màn này hiển thị trạng thái đã lưu. Dùng mã giao dịch để kiểm tra trên payOS khi đối soát.</p>
      {query.loading ? <TableSkeleton /> : query.error ? <ErrorState error={query.error} onRetry={() => void query.refetch()} /> : rows.length === 0 ?
        <EmptyState title="Không có giao dịch phù hợp" /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead><tr>{["Thời gian", "Loại", "Trạng thái", "Số tiền", "Mã đối soát", "Tài xế"].map((heading) => (
                <th key={heading} scope="col" className="p-2">{heading}</th>
              ))}</tr></thead>
              <tbody>{rows.map((row) => <tr key={row.id} className="border-t border-line">
                <td className="p-2">{new Date(row.createdAt).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}</td>
                <td className="p-2">{labels[row.kind] ?? row.kind}</td>
                <td className="p-2">{labels[row.status] ?? row.status}</td>
                <td className="p-2">{money.format(BigInt(row.amount))}</td>
                <td className="p-2 font-mono">{row.reference}</td>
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
