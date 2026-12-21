'use client';

import { gql } from '@apollo/client';
import { useQuery } from '@apollo/client/react';
import { RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/field';
import { Card, CardHeader, EmptyState, ErrorState, PageHeader, TableSkeleton } from '@/components/ui/misc';
import { Table, Td, Th, Tr } from '@/components/ui/table';
import { UsageLineChart } from './usage-line-chart';

const USAGE = gql`query AdminVilaoUsage($days: Int!) {
  adminVilaoUsage(days: $days) {
    from to
    summary { requests successes failures inputTokens outputTokens cacheReadTokens totalTokens costVnd averageLatencyMs averageTtftMs }
    daily { date requests successes failures inputTokens outputTokens cacheReadTokens totalTokens costVnd averageLatencyMs averageTtftMs }
  }
}`;

type Metrics = {
  requests: number; successes: number; failures: number; inputTokens: number; outputTokens: number;
  cacheReadTokens: number; totalTokens: number; costVnd: number; averageLatencyMs: number; averageTtftMs: number;
};
type Usage = { from: string; to: string; summary: Metrics; daily: (Metrics & { date: string })[] };

const number = new Intl.NumberFormat('vi-VN');
const compact = new Intl.NumberFormat('vi-VN', { notation: 'compact', maximumFractionDigits: 1 });
const vnd = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 2 });
const utc = new Intl.DateTimeFormat('vi-VN', { timeZone: 'UTC', dateStyle: 'short', timeStyle: 'short' });
const ms = (value: number) => `${number.format(Math.round(value))} ms`;
const colors = { green: 'var(--color-brand-700)', blue: '#2563eb', purple: '#7c3aed', red: '#dc2626' };

function UsageDetails({ usage }: { usage: Usage }) {
  const { summary, daily } = usage;
  const dates = daily.map(day => day.date);
  const cards = [
    { label: 'Tổng request', value: number.format(summary.requests), detail: `${number.format(summary.successes)} thành công · ${number.format(summary.failures)} lỗi` },
    { label: 'Tổng token', value: number.format(summary.totalTokens), detail: `Vào ${number.format(summary.inputTokens)} · Ra ${number.format(summary.outputTokens)}` },
    { label: 'Token đọc cache', value: number.format(summary.cacheReadTokens), detail: 'Theo thống kê ViLao' },
    { label: 'Chi phí ViLao', value: vnd.format(summary.costVnd), detail: 'Số tiền ViLao ghi nhận cho key này' },
    { label: 'Độ trễ trung bình', value: ms(summary.averageLatencyMs), detail: `Token đầu tiên: ${ms(summary.averageTtftMs)}` },
  ];

  return <>
    <p className="text-sm text-muted">Kỳ thống kê: {utc.format(new Date(usage.from))} – {utc.format(new Date(usage.to))} (UTC)</p>
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
      {cards.map(card => <Card key={card.label} className="p-4">
        <p className="text-sm font-medium text-muted">{card.label}</p>
        <p className="mt-3 break-words text-xl font-semibold tabular-nums text-brand-800">{card.value}</p>
        <p className="mt-1 text-xs text-muted">{card.detail}</p>
      </Card>)}
    </div>
    {daily.length > 0 && <div className="grid min-w-0 gap-3 xl:grid-cols-2">
      <UsageLineChart title="Xu hướng request" description="Theo ngày (UTC) · di chuột hoặc chạm để xem số liệu" dates={dates} format={number.format} axisFormat={compact.format} series={[
        { label: 'Thành công', color: colors.green, values: daily.map(day => day.successes) },
        { label: 'Lượt lỗi', color: colors.red, dashed: true, values: daily.map(day => day.failures) },
      ]} />
      <UsageLineChart title="Token theo ngày" description="Token do ViLao báo cáo" dates={dates} format={number.format} axisFormat={compact.format} series={[
        { label: 'Đầu vào', color: colors.blue, values: daily.map(day => day.inputTokens) },
        { label: 'Đầu ra', color: colors.purple, values: daily.map(day => day.outputTokens) },
        { label: 'Đọc cache', color: colors.green, values: daily.map(day => day.cacheReadTokens) },
      ]} />
      <UsageLineChart title="Xu hướng chi phí" description="Chi phí ViLao ghi nhận (VND)" dates={dates} format={vnd.format} axisFormat={compact.format} series={[
        { label: 'Chi phí', color: colors.green, values: daily.map(day => day.costVnd) },
      ]} />
      <UsageLineChart title="Độ trễ theo ngày" description="Độ trễ trung bình và thời gian đến token đầu tiên" dates={dates} format={ms} axisFormat={compact.format} series={[
        { label: 'Độ trễ', color: colors.purple, values: daily.map(day => day.requests ? day.averageLatencyMs : null) },
        { label: 'Token đầu tiên', color: colors.blue, values: daily.map(day => day.requests ? day.averageTtftMs : null) },
      ]} />
    </div>}
    <Card>
      <CardHeader title="Lịch sử theo ngày" description="Số liệu của key ViLao đã cấu hình; tổng kỳ lấy trực tiếp từ ViLao." />
      <Table>
        <thead><tr><Th>Ngày (UTC)</Th><Th>Request</Th><Th>Lỗi</Th><Th>Token vào</Th><Th>Token ra</Th><Th>Token cache</Th><Th>Tổng token</Th><Th>Chi phí</Th></tr></thead>
        <tbody>{[...daily].reverse().map(day => <Tr key={day.date}>
          <Td className="whitespace-nowrap">{day.date.split('-').reverse().join('/')}</Td>
          {[day.requests, day.failures, day.inputTokens, day.outputTokens, day.cacheReadTokens, day.totalTokens].map((value, i) => <Td key={i} className="tabular-nums">{number.format(value)}</Td>)}
          <Td className="whitespace-nowrap tabular-nums">{vnd.format(day.costVnd)}</Td>
        </Tr>)}</tbody>
      </Table>
    </Card>
  </>;
}

export function AiUsageView() {
  const [days, setDays] = useState(7);
  const query = useQuery<{ adminVilaoUsage: Usage }>(USAGE, { variables: { days }, fetchPolicy: 'network-only' });
  const usage = query.data?.adminVilaoUsage;

  return <section className="space-y-5">
    <PageHeader title="Sử dụng AI" description="Lịch sử request, token và chi phí từ ViLao cho key đang cấu hình." action={
      <div className="flex flex-wrap items-center gap-2">
        <Select aria-label="Khoảng thời gian thống kê" value={days} onChange={event => setDays(Number(event.target.value))}>
          <option value={1}>Hôm nay (UTC)</option><option value={7}>7 ngày gần nhất</option><option value={30}>30 ngày gần nhất</option><option value={90}>90 ngày gần nhất</option>
        </Select>
        <Button variant="secondary" disabled={query.loading} onClick={() => void query.refetch()}><RefreshCw className="size-4" aria-hidden /> Làm mới</Button>
      </div>
    } />
    {query.loading ? <Card><TableSkeleton /></Card> : query.error ? <Card><ErrorState error={query.error} onRetry={() => void query.refetch()} /></Card> : usage?.summary.requests ?
      <UsageDetails key={days} usage={usage} /> :
      <Card><EmptyState title="Chưa có lượt gọi ViLao" description="Key này không có lượt sử dụng trong khoảng thời gian đang chọn." /></Card>}
  </section>;
}
