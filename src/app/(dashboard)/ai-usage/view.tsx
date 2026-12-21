'use client';

import { gql } from '@apollo/client';
import { useQuery } from '@apollo/client/react';
import { Activity, Bot, Coins, RefreshCw, Hash, Timer, TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/field';
import { Card, CardHeader, EmptyState, ErrorState, PageHeader, TableSkeleton } from '@/components/ui/misc';
import { Table, Td, Th, Tr } from '@/components/ui/table';
import { UsageLineChart } from './usage-line-chart';

const USAGE = gql`query AdminAssistantUsage($days: Int!) {
  adminAssistantUsage(days: $days) {
    date source model requests failures inputTokens outputTokens unknownTokens unknownCost costUsd latencyMs
  }
}`;

type UsageRow = {
  date: string; source: string; model: string | null; requests: number; failures: number;
  inputTokens: number; outputTokens: number; unknownTokens: number; unknownCost: number;
  costUsd: number; latencyMs: number;
};

const number = new Intl.NumberFormat('vi-VN');
const compact = new Intl.NumberFormat('vi-VN', { notation: 'compact', maximumFractionDigits: 1 });
const percent = new Intl.NumberFormat('vi-VN', { style: 'percent', maximumFractionDigits: 2 });
const vnd = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' });
const date = new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'short' });
const sourceLabel = (source: string) => source === 'model' ? 'Model AI' : source === 'local' ? 'Xử lý nội bộ' : 'Chưa xác định';
const sum = (rows: UsageRow[], key: 'requests' | 'failures' | 'inputTokens' | 'outputTokens' | 'unknownTokens' | 'unknownCost' | 'costUsd' | 'latencyMs') => rows.reduce((total, row) => total + row[key], 0);
const milliseconds = (value: number) => `${number.format(Math.round(value))} ms`;
const chartColors = { green: 'var(--color-brand-700)', blue: '#2563eb', purple: '#7c3aed', red: '#dc2626' };

function dailyUsage(rows: UsageRow[]) {
  const byDate = new Map<string, UsageRow[]>();
  for (const row of rows) {
    const entries = byDate.get(row.date) ?? [];
    entries.push(row);
    byDate.set(row.date, entries);
  }
  const dates = Array.from(byDate.keys()).sort();
  if (!dates.length) return [];

  const dayMs = 86_400_000;
  const first = Date.parse(dates[0]);
  const last = Date.parse(dates[dates.length - 1]);
  return Array.from({ length: (last - first) / dayMs + 1 }, (_, index) => {
    const day = new Date(first + index * dayMs).toISOString().slice(0, 10);
    const entries = byDate.get(day) ?? [];
    const requests = sum(entries, 'requests');
    const failures = sum(entries, 'failures');
    const input = sum(entries, 'inputTokens');
    const output = sum(entries, 'outputTokens');
    const cost = sum(entries, 'costUsd');
    const metered = entries.filter(entry => entry.source !== 'local');
    const meteredRequests = sum(metered, 'requests');
    const allTokensUnknown = meteredRequests > 0 && sum(metered, 'unknownTokens') === meteredRequests;
    const allCostsUnknown = meteredRequests > 0 && sum(metered, 'unknownCost') === meteredRequests;
    return {
      day,
      requests: requests || null,
      model: requests ? sum(entries.filter(entry => entry.source === 'model'), 'requests') : null,
      failures: requests ? failures : null,
      input: !requests || (allTokensUnknown && !input) ? null : input,
      output: !requests || (allTokensUnknown && !output) ? null : output,
      cost: !requests || allCostsUnknown ? null : cost,
      latency: requests ? sum(entries, 'latencyMs') / requests : null,
    };
  });
}

function amount(rows: UsageRow[], rate: number | null) {
  const cost = sum(rows, 'costUsd');
  if (sum(rows, 'unknownCost') === sum(rows, 'requests') && rows.length) return 'Chưa xác định';
  if (cost === 0) return vnd.format(0);
  return rate === null ? 'Chưa quy đổi' : vnd.format(cost * rate);
}

export function AiUsageView({ usdToVnd }: { usdToVnd: number | null }) {
  const [days, setDays] = useState(7);
  const query = useQuery<{ adminAssistantUsage: UsageRow[] }>(USAGE, { variables: { days }, fetchPolicy: 'network-only' });
  const rows = query.data?.adminAssistantUsage ?? [];
  const requests = sum(rows, 'requests');
  const modelRequests = sum(rows.filter(row => row.source === 'model'), 'requests');
  const localRequests = sum(rows.filter(row => row.source === 'local'), 'requests');
  const unknownRequests = sum(rows.filter(row => row.source === 'unknown'), 'requests');
  const unknownTokens = sum(rows, 'unknownTokens');
  const unknownCost = sum(rows, 'unknownCost');
  const tokens = sum(rows, 'inputTokens') + sum(rows, 'outputTokens');
  const daily = dailyUsage(rows);
  const dates = daily.map(day => day.day);
  const failures = sum(rows, 'failures');
  const metrics = [
    { label: 'Tổng lượt xử lý', value: number.format(requests), detail: `${number.format(localRequests)} xử lý nội bộ`, icon: Activity, color: chartColors.green },
    { label: 'Lượt gọi model', value: number.format(modelRequests), detail: `${number.format(unknownRequests)} chưa xác định nguồn`, icon: Bot, color: chartColors.blue },
    { label: 'Token ghi nhận', value: unknownTokens === requests && tokens === 0 ? 'Chưa xác định' : number.format(tokens), detail: `Vào ${number.format(sum(rows, 'inputTokens'))} · Ra ${number.format(sum(rows, 'outputTokens'))}`, icon: Hash, color: chartColors.purple },
    { label: 'Chi phí ước tính', value: amount(rows, usdToVnd), detail: `${number.format(unknownCost)} lượt chưa tính được giá`, icon: Coins, color: chartColors.green },
    { label: 'Độ trễ trung bình', value: requests ? milliseconds(sum(rows, 'latencyMs') / requests) : '—', detail: `${number.format(failures)} lượt lỗi (${percent.format(requests ? failures / requests : 0)})`, icon: Timer, color: chartColors.red },
  ];

  return (
    <section className="space-y-5">
      <PageHeader title="Sử dụng AI" description="Theo dõi lượt diễn giải, token và chi phí của trợ lý RouteShare." action={
        <div className="flex flex-wrap items-center gap-2">
          <Select aria-label="Khoảng thời gian thống kê" value={days} onChange={event => setDays(Number(event.target.value))}>
            <option value={1}>Hôm nay</option><option value={7}>7 ngày gần nhất</option><option value={30}>30 ngày gần nhất</option><option value={90}>90 ngày gần nhất</option>
          </Select>
          <Button variant="secondary" disabled={query.loading} onClick={() => void query.refetch()}><RefreshCw className="size-4" aria-hidden /> Làm mới</Button>
        </div>
      } />
      {query.loading ? <Card><TableSkeleton /></Card> : query.error ? <Card><ErrorState error={query.error} onRetry={() => void query.refetch()} /></Card> : rows.length === 0 ? (
        <Card><EmptyState title="Chưa có dữ liệu sử dụng AI" description="Thống kê bắt đầu từ khi hệ thống ghi nhận request. Dữ liệu trước thời điểm đó không được khôi phục tự động." /></Card>
      ) : <>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {metrics.map(metric => <Card key={metric.label} className="p-4">
            <div className="flex items-center justify-between gap-2 text-sm font-medium text-muted"><span>{metric.label}</span><metric.icon className="size-5 shrink-0" style={{ color: metric.color }} aria-hidden /></div>
            <p className="mt-3 break-words text-xl font-semibold tabular-nums text-brand-800 2xl:text-2xl">{metric.value}</p>
            <p className="mt-1 text-xs text-muted">{metric.detail}</p>
          </Card>)}
        </div>
        {(unknownTokens > 0 || unknownCost > 0) && <Card className="flex items-start gap-3 p-4 text-sm text-muted">
          <TriangleAlert className="size-5 shrink-0 text-amber-600" aria-hidden />
          <p>Thiếu token ở {number.format(unknownTokens)} request; thiếu chi phí ở {number.format(unknownCost)} request. Tổng hiển thị chỉ gồm phần đã ghi nhận.</p>
        </Card>}
        <div className="grid min-w-0 gap-3 xl:grid-cols-2" key={days}>
          <UsageLineChart title="Xu hướng lượt xử lý" description="Theo ngày, giờ Việt Nam · di chuột hoặc chạm để xem số liệu" dates={dates} format={number.format} axisFormat={compact.format} series={[
            { label: 'Tổng lượt', color: chartColors.green, values: daily.map(day => day.requests) },
            { label: 'Gọi model', color: chartColors.blue, values: daily.map(day => day.model) },
            { label: 'Lượt lỗi', color: chartColors.red, dashed: true, values: daily.map(day => day.failures) },
          ]} />
          <UsageLineChart title="Token theo ngày" description="Token đầu vào và đầu ra đã ghi nhận" dates={dates} format={number.format} axisFormat={compact.format} series={[
            { label: 'Đầu vào', color: chartColors.blue, values: daily.map(day => day.input) },
            { label: 'Đầu ra', color: chartColors.purple, values: daily.map(day => day.output) },
          ]} />
          <UsageLineChart title="Xu hướng chi phí" description={usdToVnd === null ? 'Chưa cấu hình tỷ giá USD/VND' : `Quy đổi ước tính: 1 USD = ${vnd.format(usdToVnd)}`} dates={dates} format={vnd.format} axisFormat={compact.format} series={[
            { label: 'Chi phí ước tính (VND)', color: chartColors.green, values: daily.map(day => day.cost === null || usdToVnd === null ? null : day.cost * usdToVnd) },
          ]} />
          <UsageLineChart title="Độ trễ theo ngày" description="Thời gian xử lý trung bình trên mỗi lượt (ms)" dates={dates} format={milliseconds} axisFormat={compact.format} series={[
            { label: 'Độ trễ trung bình', color: chartColors.purple, values: daily.map(day => day.latency) },
          ]} />
        </div>
        <Card>
          <CardHeader title="Chi tiết theo ngày và model" description="Chi phí quy đổi sang VND để tham khảo; không phải hóa đơn nhà cung cấp." />
          <Table>
            <thead><tr><Th>Ngày</Th><Th>Nguồn / Model</Th><Th className="text-right">Request</Th><Th className="text-right">Lỗi</Th><Th className="text-right">Input token</Th><Th className="text-right">Output token</Th><Th className="text-right">Chi phí ước tính</Th></tr></thead>
            <tbody>{rows.map(row => <Tr key={`${row.date}:${row.source}:${row.model}`}>
              <Td className="whitespace-nowrap">{date.format(new Date(`${row.date}T00:00:00+07:00`))}</Td>
              <Td><span className="font-medium">{row.model ?? sourceLabel(row.source)}</span></Td>
              <Td className="text-right tabular-nums">{number.format(row.requests)}</Td><Td className="text-right tabular-nums">{number.format(row.failures)}</Td>
              <Td className="text-right tabular-nums">{row.unknownTokens === row.requests && row.inputTokens === 0 ? '—' : number.format(row.inputTokens)}</Td>
              <Td className="text-right tabular-nums">{row.unknownTokens === row.requests && row.outputTokens === 0 ? '—' : number.format(row.outputTokens)}</Td>
              <Td className="text-right tabular-nums">{amount([row], usdToVnd)}{row.unknownCost > 0 && row.unknownCost < row.requests && <p className="text-xs text-muted">Chưa đủ dữ liệu</p>}</Td>
            </Tr>)}</tbody>
          </Table>
        </Card>
      </>}
      <p className="text-xs text-muted">Phạm vi: request gửi đến dịch vụ diễn giải AI từ Backend; chưa bao gồm lượt chat xử lý trực tiếp tại Backend hoặc các ứng dụng khác dùng chung tài khoản nhà cung cấp.</p>
    </section>
  );
}
