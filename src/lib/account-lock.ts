import { gql, type TypedDocumentNode } from "@apollo/client";

export type AccountLockState = "PENDING" | "LOCKED" | "CANCELLED" | "UNLOCKED";

export type AccountLock = {
  id: string;
  state: AccountLockState;
  reason: string;
  requestedAt: string;
  lockedAt: string | null;
  requestedByName: string | null;
  endedByName: string | null;
  endedAt: string | null;
  endReason: string | null;
};

export type AccountLockObligations = {
  driverTrips: number;
  driverTripBookings: number;
  passengerBookings: number;
  unsettledPayments: number;
};

const ACCOUNT_LOCK_FIELDS = gql`
  fragment AccountLockFields on AccountLock {
    id state reason requestedAt lockedAt requestedByName endedByName endedAt endReason
  }
`;

export const ACCOUNT_LOCKS: TypedDocumentNode<
  { adminAccountLocks: AccountLock[]; adminAccountLockObligations: AccountLockObligations },
  { userId: string }
> = gql`
  query AdminAccountLocks($userId: ID!) {
    adminAccountLocks(userId: $userId) { ...AccountLockFields }
    adminAccountLockObligations(userId: $userId) { driverTrips driverTripBookings passengerBookings unsettledPayments }
  }
  ${ACCOUNT_LOCK_FIELDS}
`;

export const REQUEST_ACCOUNT_LOCK: TypedDocumentNode<
  { adminRequestAccountLock: AccountLock },
  { input: { userId: string; reason: string } }
> = gql`
  mutation AdminRequestAccountLock($input: RequestAccountLockInput!) {
    adminRequestAccountLock(input: $input) { ...AccountLockFields }
  }
  ${ACCOUNT_LOCK_FIELDS}
`;

export const END_ACCOUNT_LOCK: TypedDocumentNode<
  { adminEndAccountLock: AccountLock },
  { input: { lockId: string; reason: string } }
> = gql`
  mutation AdminEndAccountLock($input: EndAccountLockInput!) {
    adminEndAccountLock(input: $input) { ...AccountLockFields }
  }
  ${ACCOUNT_LOCK_FIELDS}
`;

/** Những việc còn dở khiến tài khoản chưa khoá ngay được; rỗng nghĩa là khoá được ngay. */
export function remainingWork(work: AccountLockObligations): string[] {
  return [
    work.driverTrips > 0 ? `${work.driverTrips} chuyến làm tài xế${work.driverTripBookings > 0 ? ` (${work.driverTripBookings} lượt khách đã đặt)` : ""}` : null,
    work.passengerBookings > 0 ? `${work.passengerBookings} chỗ đã đặt` : null,
    work.unsettledPayments > 0 ? `${work.unsettledPayments} khoản chưa xác nhận thanh toán` : null,
  ].filter((item): item is string => item !== null);
}
