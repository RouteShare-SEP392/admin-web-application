'use client';

import { gql } from '@apollo/client';
import { useQuery } from '@apollo/client/react';
import { useState } from 'react';
import Link from 'next/link';
import { DriverFeesView } from './view';

const OVERVIEW = gql`query WalletFinanceOverview($days: Int!, $weekly: Boolean!) {
  adminWalletFinanceOverview(days: $days, weekly: $weekly) {
    date endDate accrued collected outstanding deposits withdrawals
  }
}`;
const TRANSACTIONS = gql`query WalletFinanceTransactions($page: Int!, $kind: String!) {
  adminWalletFinanceTransactions(page: $page, kind: $kind) {
     id driverId kind amount createdAt tripId bookingId feeDue outstanding passengerPaid transactionCode
  }
}`;

const metrics = {
  accrued: 'Phí phát sinh',
  collected: 'Phí thực thu',
  outstanding: 'Phí còn thiếu cuối kỳ',
  deposits: 'Tiền nạp',
  withdrawals: 'Tiền rút',
} as const;
const kinds = { ALL: 'Tất cả', FEE: 'Phí nền tảng', TOPUP: 'Nạp ví', WITHDRAWAL: 'Rút ví' };
type Period = { date: string; endDate: string } & Record<keyof typeof metrics, string>;
type Entry = {
  id: string; driverId: string; kind: keyof typeof kinds; amount: string; createdAt: string;
  transactionCode: string | null;
  tripId: string | null; bookingId: string | null; feeDue: string | null;
  outstanding: string | null; passengerPaid: string | null;
};
function money(value: string) {
  const [whole, fraction] = value.split('.');
  const decimals = fraction?.replace(/0+$/, '');
  return BigInt(whole).toLocaleString('vi-VN') + (decimals ? ',' + decimals : '') + ' đ';
}
const cell = 'px-4 py-3 whitespace-nowrap';

export function WalletFinanceView() {
  const [tab, setTab] = useState<'overview' | 'transactions' | 'reports'>('overview');
  const [weekly, setWeekly] = useState(false);
  const [page, setPage] = useState(1);
  const [kind, setKind] = useState('ALL');
  const [selected, setSelected] = useState<Entry | null>(null);
  const overview = useQuery<{ adminWalletFinanceOverview: Period[] }>(OVERVIEW, {
    skip: tab !== 'overview', variables: { days: weekly ? 56 : 14, weekly },
  });
  const transactions = useQuery<{ adminWalletFinanceTransactions: Entry[] }>(TRANSACTIONS, {
    skip: tab !== 'transactions', variables: { page, kind },
  });
  const query = tab === 'overview' ? overview : transactions;
  const entries = transactions.data?.adminWalletFinanceTransactions ?? [];
  const periods = overview.data?.adminWalletFinanceOverview ?? [];
  const metricKeys = Object.keys(metrics) as (keyof typeof metrics)[];
  return (
    <section className="space-y-5">
      <h1 className="text-2xl font-semibold">Tài chính</h1>
      <div className="flex gap-2" aria-label="Mục tài chính">
        <button className="rounded border px-4 py-2 aria-pressed:bg-muted" aria-pressed={tab === 'overview'} onClick={() => setTab('overview')}>Tổng quan</button>
        <button className="rounded border px-4 py-2 aria-pressed:bg-muted" aria-pressed={tab === 'transactions'} onClick={() => setTab('transactions')}>Giao dịch ví</button>
        <button className="rounded border px-4 py-2 aria-pressed:bg-muted" aria-pressed={tab === 'reports'} onClick={() => setTab('reports')}>Báo cáo tài xế</button>
      </div>
      {tab === 'reports' ? <DriverFeesView /> : <>
      {tab === 'overview' ? (
        <select aria-label="Chu kỳ báo cáo" className="rounded border px-3 py-2" value={weekly ? 'week' : 'day'} onChange={(event) => setWeekly(event.target.value === 'week')}>
          <option value="day">14 ngày gần nhất · Theo ngày</option>
          <option value="week">56 ngày gần nhất · Theo tuần</option>
        </select>
      ) : (
        <select aria-label="Loại giao dịch" className="rounded border px-3 py-2" value={kind} onChange={(event) => { setKind(event.target.value); setPage(1); setSelected(null); }}>
          {Object.entries(kinds).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
      )}
      {tab === 'overview' && !query.loading && !query.error && periods.length > 0 && (
        <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {metricKeys.map((key) => {
            const amount = key === 'outstanding'
              ? periods[periods.length - 1].outstanding
              : periods.reduce((total, period) => total + BigInt(period[key]), BigInt(0)).toString();
            return <div key={key} className="rounded-lg border p-4">
              <dt className="text-sm text-muted-foreground">{metrics[key]}</dt>
              <dd className="mt-2 text-lg font-semibold tabular-nums">{money(amount)}</dd>
            </div>;
          })}
        </dl>
      )}
      {query.loading ? <p>Đang tải dữ liệu…</p> : query.error ? <p role="alert">Không tải được dữ liệu tài chính.</p> : (
        <div className="overflow-x-auto rounded-lg border">
          {tab === 'overview' ? (
            <table className="w-full text-sm">
              <thead className="bg-muted"><tr><th className={cell}>Kỳ báo cáo</th>{Object.values(metrics).map((label) => <th key={label} className={cell + ' text-right'}>{label}</th>)}</tr></thead>
              <tbody>{[...periods].reverse().map((row) => (
                <tr key={row.date} className="border-t"><td className={cell}>{row.date}{row.endDate !== row.date && ` – ${row.endDate}`}</td>
                  {metricKeys.map((key) => <td key={key} className={cell + ' text-right tabular-nums'}>{money(row[key])}</td>)}
                </tr>
              ))}</tbody>
            </table>
          ) : entries.length === 0 ? <p className="p-4">Chưa có giao dịch ghi sổ.</p> : (
            <table className="w-full text-sm">
              <thead className="bg-muted"><tr>{['Thời điểm', 'Loại', 'Tài xế', 'Số tiền', 'Chi tiết'].map((label) => <th className={cell} key={label}>{label}</th>)}</tr></thead>
              <tbody>{entries.slice(0, 30).map((row) => (
                <tr className="border-t" key={row.driverId + row.id}>
                  <td className={cell}>{new Date(row.createdAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}</td>
                  <td className={cell}>{kinds[row.kind]}</td><td className={cell}>{row.driverId}</td>
                  <td className={cell + ' text-right tabular-nums'}>{money(row.amount)}</td>
                  <td className={cell}><button className="underline" onClick={() => setSelected(row)}>Xem</button></td>
                </tr>
              ))}</tbody>
            </table>
          )}
        </div>
      )}
      {tab === 'transactions' && !query.loading && !query.error && (
        <div className="flex items-center gap-4">
          <button disabled={page === 1} onClick={() => setPage(page - 1)}>Trang trước</button>
          <span>Trang {page}</span>
          <button disabled={entries.length <= 30} onClick={() => setPage(page + 1)}>Trang sau</button>
        </div>
      )}
      {tab === 'transactions' && selected && <aside className="fixed inset-y-0 right-0 z-50 w-full max-w-md overflow-auto border-l bg-background p-6 shadow-lg" aria-label="Chi tiết giao dịch">
        <div className="flex justify-between"><h2 className="font-semibold">Chi tiết giao dịch</h2><button onClick={() => setSelected(null)}>Đóng</button></div>
        <dl className="mt-4 space-y-3 break-all">
          {Object.entries({
             'Mã giao dịch RouteShare': selected.transactionCode, 'Mã bút toán': selected.id,
             'Ngày giờ ghi sổ': new Date(selected.createdAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }),
             'Mã chuyến': selected.tripId, 'Mã đặt chỗ': selected.bookingId,
            'Tiền khách đã trả': selected.passengerPaid && money(selected.passengerPaid),
            'Phí phải thu': selected.feeDue && money(selected.feeDue),
            'Số tiền ghi sổ': money(selected.amount),
            'Phí còn thiếu hiện tại': selected.outstanding && money(selected.outstanding),
          }).map(([label, value]) => value != null && <div key={label}><dt className="text-sm text-muted-foreground">{label}</dt><dd>{value}</dd></div>)}
         </dl>
         {selected.kind !== 'FEE' && selected.transactionCode && (
           <Link className="mt-4 inline-block underline" href={`/payouts?reference=${encodeURIComponent(selected.transactionCode)}`}>
             Tra mã trong Giao dịch ví & Đối soát
           </Link>
         )}
      </aside>}
      </>}
    </section>
  );
}
