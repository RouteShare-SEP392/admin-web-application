'use client';

import { gql } from '@apollo/client';
import { useQuery } from '@apollo/client/react';
import { ChevronDown, Route } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/field';
import { Card, EmptyState, ErrorState, TableSkeleton } from '@/components/ui/misc';
import { money } from './finance-money';

const TRIPS = gql`
  query AdminTripRevenue($days: Int!, $page: Int!) {
    adminTripRevenue(days: $days, page: $page) {
      tripId departureTime driverName origin destination bookingCount unpaidCount passengerPaid platformCollected
    }
  }
`;
const BOOKINGS = gql`
  query AdminBookingRevenue($tripId: ID!, $page: Int!) {
    adminBookingRevenue(tripId: $tripId, page: $page) {
      bookingId bookingCode passengerName fare passengerPaid paymentMethod collectionStatus platformCollected driverShare
    }
  }
`;
const PAGE_SIZE = 20;
const dateTime = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'short', timeStyle: 'short',
});
const methodLabels: Record<string, string> = {
  CASH: 'Tiền mặt', BANK_TRANSFER: 'Chuyển khoản', WALLET: 'Ví RouteShare',
};

type Trip = {
  tripId: string; departureTime: string; driverName: string | null;
  origin: string | null; destination: string | null; bookingCount: number; unpaidCount: number;
  passengerPaid: string | null; platformCollected: string;
};
type Booking = {
  bookingId: string; bookingCode: string; passengerName: string | null;
  fare: string | null; passengerPaid: string | null; paymentMethod: string | null;
  collectionStatus: 'UNPAID' | 'RECEIVED' | 'NOT_REQUIRED';
  platformCollected: string | null; driverShare: string | null;
};

function PageButtons({ page, hasMore, setPage }: { page: number; hasMore: boolean; setPage: (page: number) => void }) {
  if (page === 1 && !hasMore) return null;
  return (
    <nav aria-label="Phân trang báo cáo" className="flex flex-wrap items-center gap-3 px-4 py-3">
      <Button variant="secondary" size="sm" disabled={page === 1} onClick={() => setPage(page - 1)}>Trang trước</Button>
      <span className="text-sm tabular-nums text-muted">Trang {page}</span>
      <Button variant="secondary" size="sm" disabled={!hasMore} onClick={() => setPage(page + 1)}>Trang sau</Button>
    </nav>
  );
}

function TripBookings({ tripId }: { tripId: string }) {
  const [page, setPage] = useState(1);
  const query = useQuery<{ adminBookingRevenue: Booking[] }>(BOOKINGS, { variables: { tripId, page } });
  if (query.loading) return <TableSkeleton />;
  if (query.error) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  const rows = query.data?.adminBookingRevenue ?? [];
  if (!rows.length && page === 1) return <EmptyState title="Chưa có đặt chỗ chốt giá" />;
  return (
    <div className="rounded-xl border border-line bg-white">
      <ul className="divide-y divide-line">
        {rows.slice(0, PAGE_SIZE).map((booking) => {
          const received = booking.collectionStatus === 'RECEIVED';
          const unpaid = booking.collectionStatus === 'UNPAID';
          return (
            <li key={booking.bookingId} className="grid min-w-0 gap-3 p-3 sm:p-4 xl:grid-cols-[minmax(0,1fr)_2.5fr]">
              <div className="min-w-0">
                <p className="break-words font-semibold">{booking.passengerName || 'Hành khách'}</p>
                <p className="mt-1 break-all text-xs text-muted">{booking.bookingCode}</p>
                <p className={`mt-2 text-sm font-medium ${unpaid ? 'text-amber-800' : received ? 'text-brand-800' : 'text-muted'}`}>
                  {unpaid ? 'Chưa thu' : received ? 'Đã thu' : 'Không cần thanh toán'}
                  {received && booking.paymentMethod && methodLabels[booking.paymentMethod]
                    ? ` · ${methodLabels[booking.paymentMethod]}` : ''}
                </p>
              </div>
              <dl className="grid min-w-0 grid-cols-2 gap-x-3 gap-y-2 text-sm sm:grid-cols-4">
                {([
                  ['Giá chốt', booking.fare],
                  ['Khách đã trả', booking.passengerPaid],
                  ['RouteShare đã thu', booking.platformCollected],
                  ['Phần tài xế', booking.driverShare],
                ] as const).filter(([, amount]) => amount != null).map(([label, amount]) => (
                  <div key={label} className="min-w-0">
                    <dt className="text-xs text-muted">{label}</dt>
                    <dd className="mt-1 break-words font-semibold tabular-nums">{money(amount)}</dd>
                  </div>
                ))}
              </dl>
            </li>
          );
        })}
      </ul>
      <PageButtons page={page} setPage={setPage} hasMore={rows.length > PAGE_SIZE} />
    </div>
  );
}

export function TripRevenueView() {
  const [days, setDays] = useState(14);
  const [page, setPage] = useState(1);
  const [opened, setOpened] = useState<string | null>(null);
  const query = useQuery<{ adminTripRevenue: Trip[] }>(TRIPS, { variables: { days, page } });
  const rows = query.data?.adminTripRevenue ?? [];
  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line px-4 py-4 sm:px-5">
        <div>
          <h2 className="font-semibold">Doanh thu theo chuyến</h2>
          <p className="mt-1 text-sm text-muted">Lọc theo ngày khởi hành. Mỗi chuyến hiển thị số đã ghi nhận đến hiện tại.</p>
        </div>
        <Select aria-label="Khoảng ngày khởi hành" value={String(days)} onChange={(event) => {
          setDays(Number(event.target.value)); setPage(1); setOpened(null);
        }}>
          <option value="14">14 ngày gần nhất</option>
          <option value="30">30 ngày gần nhất</option>
          <option value="90">90 ngày gần nhất</option>
        </Select>
      </div>
      {query.loading ? <TableSkeleton /> : query.error
        ? <ErrorState error={query.error} onRetry={() => void query.refetch()} />
        : rows.length === 0 && page === 1 ? <EmptyState title="Chưa có chuyến chốt giá trong kỳ" /> : (
          <>
            <ul className="divide-y divide-line">
              {rows.slice(0, PAGE_SIZE).map((trip) => {
                const expanded = opened === trip.tripId;
                const id = `trip-bookings-${trip.tripId}`;
                return (
                  <li key={trip.tripId}>
                    <button type="button" aria-expanded={expanded} aria-controls={id}
                      onClick={() => setOpened(expanded ? null : trip.tripId)}
                      className="grid w-full min-w-0 items-start gap-3 px-4 py-4 text-left hover:bg-brand-50/60 focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-brand-700 sm:px-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_auto]">
                      <span className="flex min-w-0 items-start gap-3">
                        <span className="mt-0.5 rounded-lg bg-brand-50 p-2 text-brand-800"><Route className="size-4" aria-hidden /></span>
                        <span className="min-w-0">
                          <span className="block break-words font-semibold">{trip.origin && trip.destination ? `${trip.origin} → ${trip.destination}` : 'Chuyến đi'}</span>
                          <span className="mt-1 block text-sm text-muted">{dateTime.format(new Date(trip.departureTime))}{trip.driverName ? ` · ${trip.driverName}` : ''}</span>
                          <span className="mt-1 block text-sm text-muted">{trip.bookingCount} đặt chỗ
                            {trip.unpaidCount > 0 && <span className="text-amber-800"> · {trip.unpaidCount} chưa thu</span>}
                          </span>
                        </span>
                      </span>
                      <span className="grid min-w-0 grid-cols-2 gap-3 pl-11 text-sm lg:pl-0">
                        <span><span className="block text-xs text-muted">Khách đã trả</span><span className="mt-1 block break-words font-semibold tabular-nums">{trip.passengerPaid == null ? 'Chưa ghi nhận' : money(trip.passengerPaid)}</span></span>
                        <span><span className="block text-xs text-muted">RouteShare đã thu</span><span className="mt-1 block break-words font-bold text-brand-800 tabular-nums">{money(trip.platformCollected)}</span></span>
                      </span>
                      <span className="flex items-center gap-1.5 pl-11 text-sm font-medium text-brand-800 lg:pl-0">
                        {expanded ? 'Thu gọn' : 'Xem khách'}
                        <ChevronDown className={`size-4 ${expanded ? 'rotate-180' : ''}`} aria-hidden />
                      </span>
                    </button>
                    <div id={id} hidden={!expanded}>
                      {expanded && <div className="bg-canvas p-3 sm:px-5 sm:pb-5"><TripBookings tripId={trip.tripId} /></div>}
                    </div>
                  </li>
                );
              })}
            </ul>
            <PageButtons page={page} hasMore={rows.length > PAGE_SIZE} setPage={(next) => { setPage(next); setOpened(null); }} />
          </>
        )}
    </Card>
  );
}
