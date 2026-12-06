'use client';

import { gql } from '@apollo/client';
import { useQuery } from '@apollo/client/react';
import { useState } from 'react';
import Link from 'next/link';
import { Button, buttonClass } from '@/components/ui/button';
import { Select } from '@/components/ui/field';
import { Card, EmptyState, ErrorState, PageHeader, TableSkeleton } from '@/components/ui/misc';
import { Table, Td, Th, Tr } from '@/components/ui/table';
import { DriverFeesView } from './view';
import { Wallet } from 'lucide-react';

const OVERVIEW = gql`query WalletFinanceOverview($days: Int!, $weekly: Boolean!) {
  adminWalletFinanceOverview(days: $days, weekly: $weekly) {
    date endDate accrued collected outstanding deposits withdrawals
  }
}`;
const TRANSACTIONS = gql`query WalletFinanceTransactions($page: Int!, $kind: String!) {
  adminWalletFinanceTransactions(page: $page, kind: $kind) {
     id driverId kind amount createdAt tripId bookingId feeDue outstanding passengerPaid transactionCode releasedVnd
  }
}`;

const metrics = {
  accrued: 'Phí phát sinh',
  collected: 'Phí thực thu',
  outstanding: 'Phí còn thiếu cuối kỳ',
  deposits: 'Tiền nạp đã ghi có',
  withdrawals: 'Tiền rút đã chuyển',
} as const;
const kinds = { ALL: 'Tất cả', FEE: 'Phí nền tảng', TOPUP: 'Nạp ví', WITHDRAWAL: 'Rút ví', BOOKING_WALLET: 'Ví RouteShare' };
type Period = { date: string; endDate: string } & Record<keyof typeof metrics, string>;
type Entry = {
  id: string; driverId: string; kind: keyof typeof kinds; amount: string; createdAt: string;
  transactionCode: string | null;
  tripId: string | null; bookingId: string | null; feeDue: string | null;
  outstanding: string | null; passengerPaid: string | null;
  releasedVnd: string | null;
};
function money(value: string) {
  const [whole, fraction] = value.split('.');
  const decimals = fraction?.replace(/0+$/, '');
  return BigInt(whole).toLocaleString('vi-VN') + (decimals ? ',' + decimals : '') + ' đ';
}
const amountCell = 'text-right whitespace-nowrap tabular-nums';
const sections = { overview: 'Tổng quan', transactions: 'Giao dịch ví', reports: 'Báo cáo tài xế' } as const;

export function WalletFinanceView() {
  const [tab, setTab] = useState<keyof typeof sections>('overview');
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
      <PageHeader
        title="Ví phí & Báo cáo tài xế"
        description="Theo dõi phí nền tảng, giao dịch ví và thu chi của tài xế."
        action={<Link href="/payouts" className={buttonClass('secondary')}>Giao dịch ví & Đối soát</Link>}
      />
      <Card className="flex flex-wrap gap-2 p-2" role="group" aria-label="Mục tài chính">
        {(Object.keys(sections) as (keyof typeof sections)[]).map((section) => (
          <Button key={section} variant={tab === section ? 'primary' : 'ghost'}
            aria-pressed={tab === section} onClick={() => { setTab(section); setSelected(null); }}>
            {sections[section]}
          </Button>
        ))}
      </Card>
      {tab === 'reports' ? <DriverFeesView /> : <>
      {tab === 'overview' ? (
        <Select aria-label="Chu kỳ báo cáo" value={weekly ? 'week' : 'day'} onChange={(event) => setWeekly(event.target.value === 'week')}>
          <option value="day">14 ngày gần nhất · Theo ngày</option>
          <option value="week">56 ngày gần nhất · Theo tuần</option>
        </Select>
      ) : (
        <Select aria-label="Loại giao dịch" value={kind} onChange={(event) => { setKind(event.target.value); setPage(1); setSelected(null); }}>
          {Object.entries(kinds).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </Select>
      )}
      {tab === 'overview' && !query.loading && !query.error && periods.length > 0 && (
        <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
          {metricKeys.map((key) => {
            const amount = key === 'outstanding'
              ? periods[periods.length - 1].outstanding
              : periods.reduce((total, period) => total + BigInt(period[key]), BigInt(0)).toString();
            return <div key={key} className="rounded-2xl border border-line bg-white p-4 shadow-sm">
              <dt className="text-sm font-medium text-muted">{metrics[key]}</dt>
              <dd className="mt-2 text-xl font-semibold text-brand-800 tabular-nums">{money(amount)}</dd>
            </div>;
          })}
        </dl>
      )}
      {tab === 'overview' && <p className="text-sm text-muted">Tổng theo kỳ của tất cả ví tài xế (giờ Việt Nam). Tiền rút chỉ tính khoản đã chuyển; lệnh đang chờ và khoản hoàn giữ tiền không được cộng.</p>}
      <Card className="overflow-hidden">
      {query.loading ? <TableSkeleton /> : query.error ? <ErrorState error={query.error} onRetry={() => void query.refetch()} /> : (
        <>
          {tab === 'overview' ? (
            periods.length === 0 ? <EmptyState title="Chưa có dữ liệu trong kỳ" /> : <Table>
              <thead><tr><Th>Kỳ báo cáo</Th>{Object.values(metrics).map((label) => <Th key={label} className="text-right">{label}</Th>)}</tr></thead>
              <tbody>{[...periods].reverse().map((row) => (
                <Tr key={row.date}><Td className="whitespace-nowrap">{row.date}{row.endDate !== row.date && ` – ${row.endDate}`}</Td>
                  {metricKeys.map((key) => <Td key={key} className={amountCell}>{money(row[key])}</Td>)}
                </Tr>
              ))}</tbody>
            </Table>
          ) : entries.length === 0 ? <EmptyState title="Chưa có giao dịch ghi sổ" /> : (
            <Table>
              <thead><tr><Th>Thời điểm</Th><Th>Loại</Th><Th>Tài xế</Th><Th className="text-right">Số tiền</Th><Th>Chi tiết</Th></tr></thead>
              <tbody>{entries.slice(0, 30).map((row) => (
                <Tr key={row.driverId + row.id}>
                  <Td className="whitespace-nowrap">{new Date(row.createdAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}</Td>
                  <Td>{row.kind === 'BOOKING_WALLET' ? (
                    <span className="inline-flex items-center gap-2"><Wallet size={16} aria-hidden />Ví RouteShare</span>
                  ) : kinds[row.kind]}</Td><Td className="font-mono text-xs">{row.driverId}</Td>
                  <Td className={amountCell}>{money(row.amount)}</Td>
                  <Td><Button variant="secondary" size="sm" onClick={() => setSelected(row)}>Xem</Button></Td>
                </Tr>
              ))}</tbody>
            </Table>
          )}
        </>
      )}
      {tab === 'transactions' && !query.loading && !query.error && (
        <div className="flex flex-wrap items-center gap-3 border-t border-line px-4 py-3 text-sm text-muted">
          <Button variant="secondary" size="sm" disabled={page === 1} onClick={() => setPage(page - 1)}>Trang trước</Button>
          <span className="tabular-nums">Trang {page}</span>
          <Button variant="secondary" size="sm" disabled={entries.length <= 30} onClick={() => setPage(page + 1)}>Trang sau</Button>
        </div>
      )}
      </Card>
      {tab === 'transactions' && selected && <aside className="fixed inset-y-0 right-0 z-50 w-full max-w-md overflow-auto border-l border-line bg-white p-6 shadow-lg" aria-label="Chi tiết giao dịch">
        <div className="flex items-center justify-between gap-4 border-b border-line pb-4"><h2 className="font-semibold">Chi tiết giao dịch</h2><Button variant="secondary" size="sm" onClick={() => setSelected(null)}>Đóng</Button></div>
        <dl className="mt-4 space-y-3 break-all">
          {Object.entries({
             'Mã giao dịch RouteShare': selected.transactionCode, 'Mã bút toán': selected.id,
             'Ngày giờ ghi sổ': new Date(selected.createdAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }),
             'Mã chuyến': selected.tripId, 'Mã đặt chỗ': selected.bookingId,
            'Tiền khách đã trả': selected.passengerPaid && money(selected.passengerPaid),
            [selected.kind === 'BOOKING_WALLET' ? 'Phí nền tảng đã thu' : 'Phí phải thu']: selected.feeDue && money(selected.feeDue),
            'Thu nhập vào ví tài xế': selected.kind === 'BOOKING_WALLET' && money(selected.amount),
            'Trả về ví khách': selected.releasedVnd && money(selected.releasedVnd),
            'Số tiền ghi sổ': money(selected.amount),
            'Phí còn thiếu hiện tại': selected.outstanding && money(selected.outstanding),
           }).map(([label, value]) => value != null && <div key={label}><dt className="text-sm text-muted">{label}</dt><dd>{value}</dd></div>)}
         </dl>
         {selected.kind !== 'FEE' && selected.transactionCode && (
            <Link className={`${buttonClass('secondary', 'sm')} mt-4`} href={`/payouts?reference=${encodeURIComponent(selected.transactionCode)}`}>
             Tra mã trong Giao dịch ví & Đối soát
           </Link>
         )}
      </aside>}
      </>}
    </section>
  );
}
