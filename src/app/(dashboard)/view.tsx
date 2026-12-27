"use client";

import { useQuery } from "@apollo/client/react";
import {
  Car,
  ChevronRight,
  IdCard,
  Route,
  UserCheck,
  UserPlus,
  CalendarClock,
  RefreshCw,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardHeader,
  ErrorState,
  PageHeader,
  Skeleton,
} from "@/components/ui/misc";
import { DASHBOARD_STATS } from "@/lib/graphql";
import { TRIP_STATUS } from "@/lib/labels";
import { isProposedApiMocked } from "@/lib/mock-mode";
import type { DashboardStats } from "@/lib/types";
import { formatNumber } from "@/lib/utils";

export function DashboardView() {
  const { data, loading, error, refetch } = useQuery(DASHBOARD_STATS);
  const stats = data?.adminDashboardStats;

  return (
    <>
      <PageHeader
        title="Tổng quan"
        action={<Button variant="secondary" disabled={loading} onClick={() => void refetch()}><RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} aria-hidden />Làm mới</Button>}
        mocked={isProposedApiMocked()}
      />

      {!stats && loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
      ) : error || !stats ? (
        <Card>
          <ErrorState error={error} onRetry={() => refetch()} />
        </Card>
      ) : (
        <div className="space-y-6">
          <div className="grid gap-px overflow-hidden rounded-2xl border border-line bg-line min-[420px]:grid-cols-2 xl:grid-cols-4">
            <StatTile
              icon={CalendarClock}
              label="Chuyến đã đăng"
              value={stats.tripsByStatus.find(({ status }) => status === 'PUBLISHED')?.count ?? 0}
              note="Đã đăng, chưa bắt đầu"
            />
            <StatTile
              icon={UserCheck}
              label="Tài xế đã duyệt"
              value={stats.approvedDrivers}
              note="Hồ sơ tài xế ở trạng thái đã duyệt"
            />
            <StatTile
              icon={Route}
              label="Chuyến đang chạy"
              value={stats.tripsByStatus.find(({ status }) => status === 'IN_PROGRESS')?.count ?? 0}
              note="Đã bắt đầu trên ứng dụng"
            />
            <StatTile
              icon={UserPlus}
              label="Người dùng mới"
              value={stats.newUsersLast7Days}
              note={`Trong 7 ngày qua · Tổng ${formatNumber(stats.totalUsers)} tài khoản`}
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <Card>
              <CardHeader title="Chuyến đi theo trạng thái" description="Tất cả chuyến đã tạo" />
              <TripStatusBars rows={stats.tripsByStatus} />
            </Card>

            <Card>
              <CardHeader title="Hàng chờ xét duyệt" action={<span className="rounded-md bg-brand-50 px-2 py-1 text-xs font-semibold text-brand-700">{formatNumber(stats.pendingDriverVerifications + stats.pendingVehicleVerifications)}</span>} />
              <ul className="divide-y divide-line">
                <TaskLink
                  href="/verifications/drivers"
                  icon={IdCard}
                  label="Giấy tờ tài xế chờ duyệt"
                  note="Gồm cả giấy tờ gửi thêm hoặc gửi lại"
                  count={stats.pendingDriverVerifications}
                />
                <TaskLink
                  href="/verifications/vehicles"
                  icon={Car}
                  label="Giấy tờ xe chờ duyệt"
                  count={stats.pendingVehicleVerifications}
                />
              </ul>
              <div className="m-5 rounded-xl bg-gray-50 p-4"><p className="text-xs font-medium text-muted">Tra cứu nhanh</p><div className="mt-3 flex flex-wrap gap-2">{[["/trips", "Chuyến đi"], ["/users", "Người dùng"], ["/journey-history", "Lịch sử"]].map(([href, label]) => <Link key={href} href={href} className="rounded-lg border border-line bg-white px-3 py-2 text-xs font-medium transition-colors hover:border-brand-300 hover:text-brand-700">{label}</Link>)}</div></div>
            </Card>
          </div>
        </div>
      )}
    </>
  );
}

function StatTile({
  icon: Icon,
  label,
  value,
  note,
}: {
  icon: LucideIcon;
  label: string;
  value: number;
  note: string;
}) {
  return (
    <div className="relative min-w-0 overflow-hidden bg-white p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-muted">{label}</p>
        <span className="inline-flex size-8 items-center justify-center text-brand-700">
          <Icon className="size-5" aria-hidden />
        </span>
      </div>
      <p className="mt-3 text-4xl font-semibold tracking-tight tabular-nums">
        {formatNumber(value)}
      </p>
      <p className="mt-1 text-sm text-muted">{note}</p>
    </div>
  );
}

function TaskLink({
  href,
  icon: Icon,
  label,
  note,
  count,
}: {
  href: string;
  icon: LucideIcon;
  label: string;
  note?: string;
  count: number;
}) {
  return (
    <li>
      <Link
        href={href}
        className="rs-task-link group flex min-h-16 items-center gap-3 px-5 py-3.5 text-sm transition-colors hover:bg-brand-50/60"
      >
        <Icon className="size-5 shrink-0 text-brand-700" aria-hidden />
        <span className="min-w-0 flex-1">
          <span className="block font-medium">{label}</span>
          {note && <span className="mt-0.5 block text-xs text-muted">{note}</span>}
        </span>
        <span
          className={
            count > 0
              ? "rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-brand-900 tabular-nums"
              : "text-muted tabular-nums"
          }
        >
          {formatNumber(count)}
        </span>
        <ChevronRight className="size-4 text-subtle transition-transform group-hover:translate-x-1" aria-hidden />
      </Link>
    </li>
  );
}

function TripStatusBars({ rows }: { rows: DashboardStats["tripsByStatus"] }) {
  const max = Math.max(...rows.map((row) => row.count), 1);
  return (
    <ul className="space-y-3 p-5">
      {rows.map((row) => (
        <li key={row.status} className="grid grid-cols-[6rem_minmax(0,1fr)_3.5rem] items-center gap-2 text-sm sm:grid-cols-[7rem_minmax(0,1fr)_4rem] sm:gap-3">
          <span className="text-muted">{TRIP_STATUS[row.status].label}</span>
          <span className="rs-status-bar h-3 rounded-full bg-gradient-to-r from-brand-700 to-brand-400" style={{ width: `${(row.count / max) * 100}%` }} />
          <span className="text-right font-medium tabular-nums">{formatNumber(row.count)}</span>
        </li>
      ))}
    </ul>
  );
}
