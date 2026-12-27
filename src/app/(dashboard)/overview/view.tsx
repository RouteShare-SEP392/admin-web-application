"use client";

import { useQuery } from "@apollo/client/react";
import { RefreshCw } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, ErrorState, PageHeader, Skeleton } from "@/components/ui/misc";
import { DASHBOARD_STATS } from "@/lib/graphql";
import { TRIP_STATUS } from "@/lib/labels";
import { OVERVIEW, PLATFORM_FEES, type Overview } from "@/lib/overview";
import type { DashboardStats } from "@/lib/types";
import { formatCurrency, formatDate, formatNumber } from "@/lib/utils";
import { TrendChart, type TrendPoint } from "./trend-chart";

const PERIODS = [7, 30, 90];

export function OverviewView() {
  const [days, setDays] = useState(30);
  const overview = useQuery(OVERVIEW, { variables: { days }, fetchPolicy: "cache-and-network" });
  const fees = useQuery(PLATFORM_FEES, { variables: { days }, fetchPolicy: "cache-and-network" });
  const totals = useQuery(DASHBOARD_STATS, { fetchPolicy: "cache-and-network" });
  const loading = overview.loading || fees.loading || totals.loading;
  const data = (overview.data ?? overview.previousData)?.adminOverview;
  const stale = overview.loading && !overview.data;
  const feeRows = fees.error ? undefined : fees.data?.adminWalletFinanceOverview;

  function refresh() {
    for (const query of [overview, fees, totals]) void query.refetch().catch(() => {});
  }

  return (
    <>
      <PageHeader
        title="Tổng quan"
        description="Tình hình hoạt động của ứng dụng, tính theo ngày Việt Nam."
        action={<Button variant="secondary" disabled={loading} onClick={refresh}><RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} aria-hidden />Làm mới</Button>}
      />

      <section className="mb-8" aria-labelledby="overview-now">
        <h2 id="overview-now" className="mb-3 text-lg font-semibold">Hiện tại</h2>
        {totals.error ? <Card><ErrorState error={totals.error} onRetry={() => void totals.refetch().catch(() => {})} /></Card>
          : !totals.data ? <Skeleton className="h-28" />
          : <Now stats={totals.data.adminDashboardStats} openCases={data?.openSupportCases} />}
      </section>

      <section aria-labelledby="overview-period">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="overview-period" className="text-lg font-semibold">Trong {days} ngày qua</h2>
            <p className="text-sm text-muted">So với {days} ngày liền trước, tính tới cùng thời điểm.</p>
          </div>
          <div className="flex gap-2" role="group" aria-label="Khoảng thời gian">
            {PERIODS.map((value) => <Button key={value} size="sm" variant={days === value ? "primary" : "secondary"} aria-pressed={days === value} onClick={() => setDays(value)}>{value} ngày</Button>)}
          </div>
        </div>
        {overview.error ? <Card><ErrorState error={overview.error} onRetry={() => void overview.refetch().catch(() => {})} /></Card>
          : !data ? <Skeleton className="h-96" />
          : <div className={`space-y-6 transition-opacity ${stale ? "opacity-50" : ""}`} aria-busy={stale}>
              <Period data={data} platformFee={feeRows?.reduce((sum, row) => sum + Number(row.collected), 0)} feeFailed={!!fees.error} />
              <Daily rows={data.daily} />
            </div>}
      </section>
    </>
  );
}

function Now({ stats, openCases }: { stats: DashboardStats; openCases?: number }) {
  const trips = (status: string) => stats.tripsByStatus.find((row) => row.status === status)?.count ?? 0;
  const pending = stats.pendingDriverVerifications + stats.pendingVehicleVerifications;
  const max = Math.max(...stats.tripsByStatus.map(({ count }) => count), 1);
  return <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
    <TileGrid>
      <Tile label="Tổng tài khoản" value={formatNumber(stats.totalUsers)} note={`${formatNumber(stats.approvedDrivers)} tài xế đã duyệt`} href="/users" />
      <Tile label="Chuyến đang chạy" value={formatNumber(trips("IN_PROGRESS"))} note={`${formatNumber(trips("PUBLISHED"))} chuyến đang mở`} href="/trips" />
      <Tile label="Yêu cầu chưa xử lý xong" value={openCases === undefined ? "—" : formatNumber(openCases)} note="Hồ sơ hỗ trợ sau chuyến" href="/support-cases" />
      <Tile label="Giấy tờ chờ duyệt" value={formatNumber(pending)} note={`${formatNumber(stats.pendingDriverVerifications)} tài xế · ${formatNumber(stats.pendingVehicleVerifications)} xe`} href={stats.pendingDriverVerifications || !stats.pendingVehicleVerifications ? "/verifications/drivers" : "/verifications/vehicles"} />
    </TileGrid>
    <Card>
      <CardHeader title="Chuyến đi theo trạng thái" description="Tất cả chuyến đã tạo" />
      <ul className="space-y-3 p-4">
        {stats.tripsByStatus.map(({ status, count }) => <li key={status} className="grid grid-cols-[6rem_minmax(0,1fr)_3.5rem] items-center gap-3 text-sm">
          <span className="text-muted">{TRIP_STATUS[status].label}</span>
          <span className="rs-status-bar h-3 rounded-r bg-brand-500" style={{ width: `${(count / max) * 100}%` }} />
          <span className="text-right font-medium tabular-nums">{formatNumber(count)}</span>
        </li>)}
      </ul>
    </Card>
  </div>;
}

function Period({ data: { current, previous }, platformFee, feeFailed }: { data: Overview; platformFee?: number; feeFailed: boolean }) {
  return <TileGrid wide>
    <Tile label="Lượt đặt chỗ" value={formatNumber(current.bookings)} change={[current.bookings, previous.bookings]} note={`${share(current.acceptedBookings, current.bookings)} được nhận · ${share(current.cancelledBookings, current.bookings)} bị hủy`} href="/operations/bookings" />
    <Tile label="Chuyến hoàn thành" value={formatNumber(current.completedTrips)} change={[current.completedTrips, previous.completedTrips]} note={`Trên ${formatNumber(current.trips)} chuyến tới giờ · ${share(current.cancelledTrips, current.trips)} bị hủy`} href="/journey-history" />
    <Tile label="Tiền khách đã trả" value={formatCurrency(current.passengerPaid)} change={[current.passengerPaid, previous.passengerPaid]} note="Khoản đã xác nhận thu; khách trả cho tài xế" href="/operations/payments" />
    <Tile label="Phí nền tảng đã thu" value={platformFee === undefined ? "—" : formatCurrency(platformFee)} note={feeFailed ? "Không tải được số liệu phí" : "Trừ từ ví tài xế"} href="/driver-fees" />
    <Tile label="Người dùng mới" value={formatNumber(current.newUsers)} change={[current.newUsers, previous.newUsers]} href="/users" />
    <Tile label="Tài xế có chuyến" value={formatNumber(current.activeDrivers)} change={[current.activeDrivers, previous.activeDrivers]} note="Có ít nhất một chuyến hoàn thành" />
    <Tile label="Yêu cầu hỗ trợ mới" value={formatNumber(current.supportCases)} change={[current.supportCases, previous.supportCases]} href="/support-cases" />
    <Tile label="Điểm đánh giá" value={current.averageRating === null ? "—" : `${rating(current.averageRating)}/5`} note={`${formatNumber(current.reviews)} đánh giá · Kỳ trước ${previous.averageRating === null ? "chưa có" : rating(previous.averageRating)}`} href="/operations/reviews" />
  </TileGrid>;
}

function Daily({ rows }: { rows: Overview["daily"] }) {
  // Ninety daily points read as noise, so the longest period is drawn by week, counted back from today.
  const size = rows.length > 31 ? 7 : 1;
  const points = (key: Exclude<keyof Overview["daily"][number], "date">): TrendPoint[] => {
    const result: TrendPoint[] = [];
    for (let end = rows.length; end > 0; end -= size) {
      const group = rows.slice(Math.max(0, end - size), end);
      result.unshift({ from: group[0].date, to: group[group.length - 1].date, value: group.reduce((sum, row) => sum + row[key], 0) });
    }
    return result;
  };
  return <>
    <p className="text-sm text-muted">{size === 1 ? "Biểu đồ theo ngày." : "Biểu đồ theo tuần, mỗi điểm gộp 7 ngày."}</p>
    <div className="grid gap-4 lg:grid-cols-2">
      <TrendChart title="Lượt đặt chỗ" points={points("bookings")} />
      <TrendChart title="Chuyến hoàn thành" points={points("completedTrips")} />
      <TrendChart title="Tiền khách đã trả" points={points("passengerPaid")} format={formatCurrency} />
      <TrendChart title="Người dùng mới" points={points("newUsers")} />
    </div>
    <details className="rounded-2xl border border-line bg-white">
      <summary className="cursor-pointer px-4 py-3 text-sm font-medium">Xem số từng ngày</summary>
      <div className="max-h-96 overflow-auto border-t border-line">
        <table className="w-full min-w-lg text-sm tabular-nums">
          <thead className="sticky top-0 bg-white text-left text-muted"><tr>{["Ngày", "Đặt chỗ", "Hoàn thành", "Khách đã trả", "Người dùng mới"].map((label, index) => <th key={label} scope="col" className={`px-4 py-2 font-medium ${index ? "text-right" : ""}`}>{label}</th>)}</tr></thead>
          <tbody className="divide-y divide-line">
            {rows.toReversed().map((row) => <tr key={row.date}>
              <th scope="row" className="px-4 py-2 text-left font-normal">{formatDate(row.date)}</th>
              <td className="px-4 py-2 text-right">{formatNumber(row.bookings)}</td>
              <td className="px-4 py-2 text-right">{formatNumber(row.completedTrips)}</td>
              <td className="px-4 py-2 text-right">{formatCurrency(row.passengerPaid)}</td>
              <td className="px-4 py-2 text-right">{formatNumber(row.newUsers)}</td>
            </tr>)}
          </tbody>
        </table>
      </div>
    </details>
  </>;
}

const rating = (value: number) => value.toLocaleString("vi-VN", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const share = (part: number, whole: number) => whole ? `${Math.round((part / whole) * 100)}%` : "0%";

function TileGrid({ wide, children }: { wide?: boolean; children: React.ReactNode }) {
  return <div className={`grid gap-px overflow-hidden rounded-2xl border border-line bg-line min-[420px]:grid-cols-2 ${wide ? "xl:grid-cols-4" : ""}`}>{children}</div>;
}

function Tile({ label, value, change, note, href }: { label: string; value: string; change?: [current: number, previous: number]; note?: string; href?: string }) {
  return <div className="min-w-0 bg-white p-4">
    <p className="text-sm font-medium text-muted">{href ? <Link className="underline decoration-line underline-offset-4 hover:text-brand-700" href={href}>{label}</Link> : label}</p>
    <p className="mt-2 text-2xl font-semibold tracking-tight break-words tabular-nums">{value}</p>
    {change ? <p className="mt-1 text-sm">{compare(...change)}</p> : null}
    {note ? <p className="mt-1 text-sm text-muted">{note}</p> : null}
  </div>;
}

/** Direction only: whether more is better depends on the figure, so it carries no good/bad colour. */
function compare(current: number, previous: number) {
  if (previous === 0) return current === 0 ? "Bằng kỳ trước" : "Kỳ trước chưa có";
  const percent = Math.round(((current - previous) / previous) * 100);
  if (percent === 0) return "Gần bằng kỳ trước";
  return `${percent > 0 ? "▲ Tăng" : "▼ Giảm"} ${formatNumber(Math.abs(percent))}% so với kỳ trước`;
}
