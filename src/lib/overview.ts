import { gql, type TypedDocumentNode } from "@apollo/client";

export interface OverviewPeriod {
  newUsers: number;
  trips: number;
  completedTrips: number;
  cancelledTrips: number;
  activeDrivers: number;
  bookings: number;
  acceptedBookings: number;
  cancelledBookings: number;
  passengerPaid: number;
  supportCases: number;
  reviews: number;
  averageRating: number | null;
}

export interface OverviewDay {
  date: string;
  newUsers: number;
  completedTrips: number;
  bookings: number;
  passengerPaid: number;
}

export interface Overview {
  current: OverviewPeriod;
  previous: OverviewPeriod;
  openSupportCases: number;
  daily: OverviewDay[];
}

export const OVERVIEW: TypedDocumentNode<{ adminOverview: Overview }, { days: number }> = gql`
  fragment OverviewPeriodFields on AdminOverviewPeriod {
    newUsers trips completedTrips cancelledTrips activeDrivers bookings acceptedBookings cancelledBookings
    passengerPaid supportCases reviews averageRating
  }
  query AdminOverview($days: Int!) {
    adminOverview(days: $days) {
      current { ...OverviewPeriodFields }
      previous { ...OverviewPeriodFields }
      openSupportCases
      daily { date newUsers completedTrips bookings passengerPaid }
    }
  }
`;

/** Separate from the overview so a finance failure leaves the other figures on screen. */
export const PLATFORM_FEES: TypedDocumentNode<
  { adminWalletFinanceOverview: { date: string; collected: string }[] },
  { days: number }
> = gql`
  query OverviewPlatformFees($days: Int!) {
    adminWalletFinanceOverview(days: $days, weekly: false) { date collected }
  }
`;
