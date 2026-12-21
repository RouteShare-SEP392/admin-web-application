'use client';

import { gql } from '@apollo/client';
import { useQuery } from '@apollo/client/react';
import { Activity, Bot, Coins, RefreshCw, Hash, TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/field';
import { Card, CardHeader, EmptyState, ErrorState, PageHeader, TableSkeleton } from '@/components/ui/misc';
import { Table, Td, Th, Tr } from '@/components/ui/table';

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
const usd = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 8 });
const date = new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'short' });
const sourceLabel = (source: string) => source === 'model' ? 'Model AI' : source === 'local' ? 'Xử lý nội bộ' : 'Chưa xác định';
const sum = (rows: UsageRow[], key: 'requests' | 'failures' | 'inputTokens' | 'outputTokens' | 'unknownTokens' | 'unknownCost' | 'costUsd' | 'latencyMs') => rows.reduce((total, row) => total + row[key], 0);

function amount(rows: UsageRow[]) {
  return sum(rows, 'unknownCost') === sum(rows, 'requests') && rows.length ? 'Chưa xác định' : usd.format(sum(rows, 'costUsd'));
}

export function AiUsageView() {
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
  const daily = Array.from(new Set(rows.map(row => row.date))).sort().map(day => {
    const entries = rows.filter(row => row.date === day);
    return { day, model: sum(entries.filter(row => row.source === 'model'), 'requests'), requests: sum(entries, 'requests') };
  });
  const max = Math.max(1, ...daily.map(day => day.requests));
  const metrics = [
    { label: 'Request diễn giải', value: number.format(requests), detail: `${number.format(localRequests)} xử lý nội bộ`, icon: Activity },
    { label: 'Request gọi model', value: number.format(modelRequests), detail: `${number.format(unknownRequests)} chưa xác định nguồn`, icon: Bot },
    { label: 'Token ghi nhận', value: unknownTokens === requests && tokens === 0 ? 'Chưa xác định' : number.format(tokens), detail: `Vào ${number.format(sum(rows, 'inputTokens'))} · Ra ${number.format(sum(rows, 'outputTokens'))}`, icon: Hash },
    { label: 'Chi phí ước tính', value: amount(rows), detail: `${number.format(unknownCost)} request chưa tính được giá`, icon: Coins },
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
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {metrics.map(metric => <Card key={metric.label} className="p-4">
            <div className="flex items-center justify-between gap-2 text-sm font-medium text-muted"><span>{metric.label}</span><metric.icon className="size-5 text-brand-700" aria-hidden /></div>
            <p className="mt-3 break-words text-2xl font-semibold tabular-nums text-brand-800">{metric.value}</p>
            <p className="mt-1 text-xs text-muted">{metric.detail}</p>
          </Card>)}
        </div>
        {(unknownTokens > 0 || unknownCost > 0) && <Card className="flex items-start gap-3 p-4 text-sm text-muted">
          <TriangleAlert className="size-5 shrink-0 text-amber-600" aria-hidden />
          <p>Thiếu token ở {number.format(unknownTokens)} request; thiếu chi phí ở {number.format(unknownCost)} request. Tổng hiển thị chỉ gồm phần đã ghi nhận.</p>
        </Card>}
        <Card>
          <CardHeader title="Lượt sử dụng theo ngày" description="Giờ Việt Nam · màu đậm: lượt gọi model, màu nhạt: các lượt còn lại." />
          <div className="space-y-3 p-4">
            {daily.map(day => <div key={day.day} className="grid grid-cols-[5.5rem_1fr_3rem] items-center gap-3 text-sm">
              <span className="tabular-nums text-muted">{date.format(new Date(`${day.day}T00:00:00+07:00`))}</span>
              <div className="h-4 overflow-hidden rounded bg-canvas" role="img" aria-label={`${day.requests} request, ${day.model} gọi model`}>
                <div className="h-full rounded bg-brand-200" style={{ width: `${day.requests / max * 100}%` }}><div className="h-full rounded bg-brand-700" style={{ width: `${day.model / day.requests * 100}%` }} /></div>
              </div><span className="text-right tabular-nums">{number.format(day.requests)}</span>
            </div>)}
          </div>
          <div className="flex flex-wrap gap-x-8 gap-y-2 border-t border-line p-4 text-sm text-muted">
            <span>Lỗi diễn giải: <strong className="text-ink">{number.format(sum(rows, 'failures'))} ({number.format(sum(rows, 'failures') / requests * 100)}%)</strong></span>
            <span>Thời gian xử lý trung bình: <strong className="text-ink">{number.format(Math.round(sum(rows, 'latencyMs') / requests))} ms</strong></span>
          </div>
        </Card>
        <Card>
          <CardHeader title="Chi tiết theo ngày và model" description="Chi phí tính bằng USD theo đơn giá cấu hình tại thời điểm request; không phải hóa đơn nhà cung cấp." />
          <Table>
            <thead><tr><Th>Ngày</Th><Th>Nguồn / Model</Th><Th className="text-right">Request</Th><Th className="text-right">Lỗi</Th><Th className="text-right">Input token</Th><Th className="text-right">Output token</Th><Th className="text-right">Chi phí ước tính</Th></tr></thead>
            <tbody>{rows.map(row => <Tr key={`${row.date}:${row.source}:${row.model}`}>
              <Td className="whitespace-nowrap">{date.format(new Date(`${row.date}T00:00:00+07:00`))}</Td>
              <Td><span className="font-medium">{row.model ?? sourceLabel(row.source)}</span></Td>
              <Td className="text-right tabular-nums">{number.format(row.requests)}</Td><Td className="text-right tabular-nums">{number.format(row.failures)}</Td>
              <Td className="text-right tabular-nums">{row.unknownTokens === row.requests && row.inputTokens === 0 ? '—' : number.format(row.inputTokens)}</Td>
              <Td className="text-right tabular-nums">{row.unknownTokens === row.requests && row.outputTokens === 0 ? '—' : number.format(row.outputTokens)}</Td>
              <Td className="text-right tabular-nums">{amount([row])}{row.unknownCost > 0 && row.unknownCost < row.requests && <p className="text-xs text-muted">Chưa đủ dữ liệu</p>}</Td>
            </Tr>)}</tbody>
          </Table>
        </Card>
      </>}
      <p className="text-xs text-muted">Phạm vi: request gửi đến dịch vụ diễn giải AI từ Backend; chưa bao gồm lượt chat xử lý trực tiếp tại Backend hoặc các ứng dụng khác dùng chung tài khoản nhà cung cấp.</p>
    </section>
  );
}
