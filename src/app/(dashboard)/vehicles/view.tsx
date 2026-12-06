"use client";

import { gql, type TypedDocumentNode } from "@apollo/client";
import { useQuery } from "@apollo/client/react";
import Link from "next/link";
import { useState } from "react";
import { Input, Select } from "@/components/ui/field";
import { Card, EmptyState, ErrorState, PageHeader, TableSkeleton } from "@/components/ui/misc";
import { Pagination } from "@/components/ui/table";
import { TRIPS } from "@/lib/graphql";
import { TRIP_STATUS, VEHICLE_TYPE } from "@/lib/labels";
import { isExistingApiMocked } from "@/lib/mock-mode";
import type { Page, TripStatus } from "@/lib/types";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { formatDateTime } from "@/lib/utils";
import { TripRoute } from "@/components/trip-route";

const reviewLabels = {
  NOT_SUBMITTED: "Chưa nộp", PENDING: "Chờ duyệt", APPROVED: "Đã duyệt", REJECTED: "Từ chối",
} as const;
type ReviewStatus = keyof typeof reviewLabels;
type PageInput = { page: number; pageSize: number };
type VehicleRow = {
  id: string; make: string; model: string; plateNumber: string; isActive: boolean;
  verificationStatus: ReviewStatus; vehicleType: keyof typeof VEHICLE_TYPE;
  driverProfile: { user: { id: string; fullName: string } };
};
type Review = { id: string; documentType: string; status: ReviewStatus; createdAt: string; reviewedAt: string | null; reviewerName: string | null; rejectReason: string | null };
const vehicleFields = gql`fragment AdminVehicleSummary on Vehicle {
  id make model plateNumber isActive verificationStatus vehicleType driverProfile { user { id fullName } }
}`;
const directory: TypedDocumentNode<{ adminVehicles: Page<VehicleRow> }, { input: PageInput & { search?: string; status?: ReviewStatus } }> = gql`
  query AdminVehicleDirectory($input: AdminVehiclesInput!) {
    adminVehicles(input: $input) { total page pageSize items { ...AdminVehicleSummary } }
  }
  ${vehicleFields}
`;
const vehicle: TypedDocumentNode<{ adminVehicle: VehicleRow }, { id: string }> = gql`
  query AdminVehicleProfile($id: ID!) { adminVehicle(id: $id) { ...AdminVehicleSummary } }
  ${vehicleFields}
`;
const reviews: TypedDocumentNode<{ adminVehicleReviews: Page<Review> }, { id: string; input: PageInput }> = gql`
  query AdminVehicleHistory($id: ID!, $input: AdminPageInput!) {
    adminVehicleReviews(vehicleId: $id, input: $input) {
      total page pageSize items { id documentType status createdAt reviewedAt reviewerName rejectReason }
    }
  }
`;
const pageSize = 10;

export function VehicleDirectory() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<ReviewStatus | "">("");
  const searchTerm = useDebouncedValue(search.trim());
  const query = useQuery(directory, { variables: { input: { page, pageSize, search: searchTerm, status: status || undefined } } });
  const result = query.data?.adminVehicles;

  return <Card className="space-y-4 p-4">
    <div className="flex flex-wrap gap-3">
      <Input type="search" maxLength={100} aria-label="Tìm phương tiện" placeholder="Biển số, tên xe hoặc chủ xe" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} />
      <Select aria-label="Trạng thái xét duyệt" value={status} onChange={(event) => { setStatus(event.target.value as ReviewStatus | ""); setPage(1); }}>
        <option value="">Tất cả trạng thái xét duyệt</option>
        {Object.entries(reviewLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </Select>
    </div>
    {query.loading ? <TableSkeleton /> : query.error ? <ErrorState error={query.error} onRetry={() => void query.refetch()} /> : !result?.items.length ? <EmptyState title="Không có phương tiện phù hợp" /> : <>
      <div className="overflow-x-auto"><table className="w-full text-left text-sm">
        <thead><tr>{["Phương tiện", "Chủ xe", "Xét duyệt", "Hoạt động"].map((heading) => <th key={heading} scope="col" className="p-3">{heading}</th>)}</tr></thead>
        <tbody>{result.items.map((item) => <tr key={item.id} className="border-t border-line">
          <td className="p-3"><Link className="text-brand-700 underline" href={`/vehicles/${item.id}`}>{item.plateNumber} · {item.make} {item.model}</Link></td>
          <td className="p-3">{item.driverProfile.user.fullName}</td>
          <td className="p-3">{reviewLabels[item.verificationStatus]}</td>
          <td className="p-3">{item.isActive ? "Đang hoạt động" : "Không hoạt động"}</td>
        </tr>)}</tbody>
      </table></div>
      <Pagination page={page} pageSize={pageSize} total={result.total} onPageChange={setPage} />
    </>}
  </Card>;
}

export function VehicleHistory({ id }: { id: string }) {
  const profile = useQuery(vehicle, { variables: { id } });
  const item = profile.data?.adminVehicle;
  return <>
    <Link href="/vehicles" className="mb-4 inline-block text-brand-700 underline">← Quản lý phương tiện</Link>
    {profile.loading ? <TableSkeleton /> : profile.error || !item ? <ErrorState error={profile.error} onRetry={() => void profile.refetch()} /> : <>
      <PageHeader title={`${item.make} ${item.model} · ${item.plateNumber}`} description="Lịch sử phương tiện · Chỉ xem" mocked={isExistingApiMocked()} />
      <Card className="mb-4 p-4 text-sm">
        <Link href={`/users/${item.driverProfile.user.id}`} className="text-brand-700 underline">{item.driverProfile.user.fullName}</Link>
        {" · "}{VEHICLE_TYPE[item.vehicleType]} · {reviewLabels[item.verificationStatus]} · {item.isActive ? "Đang hoạt động" : "Không hoạt động"}
      </Card>
      <ReviewHistory id={id} />
      <VehicleTrips id={id} />
    </>}
  </>;
}

function ReviewHistory({ id }: { id: string }) {
  const [page, setPage] = useState(1);
  const query = useQuery(reviews, { variables: { id, input: { page, pageSize } } });
  const result = query.data?.adminVehicleReviews;
  return <Card className="mb-4 space-y-3 p-4">
    <h2 className="font-semibold">Lịch sử hồ sơ xét duyệt</h2>
    {query.loading ? <TableSkeleton /> : query.error ? <ErrorState error={query.error} onRetry={() => void query.refetch()} /> : !result?.items.length ? <EmptyState title="Chưa có hồ sơ xét duyệt" /> : <>
      <ul className="divide-y divide-line">{result.items.map((record) => <li key={record.id} className="py-3 text-sm">
        <p className="font-medium">{record.documentType === "VEHICLE_REGISTRATION" ? "Đăng ký xe" : "Hồ sơ phương tiện"} · {reviewLabels[record.status]}</p>
        <p className="text-muted">Ngày nộp: {formatDateTime(record.createdAt)}</p>
        {record.reviewedAt ? <p>Ngày xử lý: {formatDateTime(record.reviewedAt)}{record.reviewerName ? ` · ${record.reviewerName}` : ""}</p> : null}
        {record.rejectReason ? <p>Lý do: {record.rejectReason}</p> : null}
      </li>)}</ul>
      <Pagination page={page} pageSize={pageSize} total={result.total} onPageChange={setPage} />
    </>}
  </Card>;
}

function VehicleTrips({ id }: { id: string }) {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<TripStatus | "">("");
  const query = useQuery(TRIPS, { variables: { input: { page, pageSize, vehicleId: id, status: status || undefined } } });
  const result = query.data?.adminTrips;
  return <Card className="space-y-3 p-4">
    <h2 className="font-semibold">Các chuyến của phương tiện</h2>
    <Select aria-label="Trạng thái chuyến của phương tiện" value={status} onChange={(event) => { setStatus(event.target.value as TripStatus | ""); setPage(1); }}>
      <option value="">Tất cả trạng thái</option>
      {Object.entries(TRIP_STATUS).map(([value, meta]) => <option key={value} value={value}>{meta.label}</option>)}
    </Select>
    {query.loading ? <TableSkeleton /> : query.error ? <ErrorState error={query.error} onRetry={() => void query.refetch()} /> : !result?.items.length ? <EmptyState title="Không có chuyến phù hợp" /> : <>
      <ul className="divide-y divide-line">{result.items.map((trip) => <li key={trip.id} className="py-3 text-sm">
        <Link href={`/trips/${trip.id}`} className="text-brand-700 hover:underline"><TripRoute stops={trip.stops} /></Link>
        <p>{formatDateTime(trip.departureTime)} · {TRIP_STATUS[trip.status].label}</p>
      </li>)}</ul>
      <Pagination page={page} pageSize={pageSize} total={result.total} onPageChange={setPage} />
    </>}
  </Card>;
}
