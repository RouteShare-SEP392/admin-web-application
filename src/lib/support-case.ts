import { gql } from "@apollo/client";
import type { ConductRole, ConductRule } from "./account-conduct";
import type { UserStatus } from "./types";

export const DETAIL = gql`
  query AdminSupportCase($id: ID!) {
    adminSupportCase(id: $id) {
      id
      issueLabel
      status
      priority
      createdAt
      assignedAdminId
      bookingId
      tripId
      reporterId
      reporterName
      subjectTripId
      bookingStatus
      bookingCode
      prompt
      answer
      photoUrls
      photoLinksUnavailable
      callbackPhone
      handlingIssueKey
      conductSubjectId
      conductSubjectName
      conductSubjectStatus
      conductDecision { id code title delta reversed }
      conductGuidance {
        reportedRole
        note
        rules { code role title points guidance topicLabel }
      }
      subject {
        departure
        pickup
        dropoff
        role
      }
      finalizedFare
      receiptConfirmedAt
      relatedCaseIds
      timeline {
        kind
        occurredAt
        planned
        actorRole
        note
      }
      messages {
        id
        senderId
        body
        createdAt
      }
      savedEvidence {
        id
        senderId
        body
        createdAt
      }
      relatedBookings {
        id
        passengerName
        pickup
        dropoff
        plannedPickupAt
      }
      history {
        actorId
        kind
        createdAt
        response
        internalNote
        relatedCaseId
      }
    }
  }
`;
export const CLAIM = gql`
  mutation ClaimSupportCase($id: ID!) {
    claimSupportCase(id: $id) {
      id
      status
      assignedAdminId
    }
  }
`;
export const PUBLISH = gql`
  mutation PublishSupportCaseResult(
    $id: ID!
    $response: String!
    $internalNote: String
  ) {
    publishSupportCaseResult(
      id: $id
      response: $response
      internalNote: $internalNote
    ) {
      id
      status
    }
  }
`;
export const REASSIGN = gql`
  mutation ReassignSupportCase($id: ID!, $adminId: ID!) {
    reassignSupportCase(id: $id, adminId: $adminId) {
      id
    }
  }
`;
export const RECLASSIFY = gql`
  mutation ReclassifySupportCase($id: ID!, $issue: String!, $reason: String!) {
    reclassifySupportCase(id: $id, issue: $issue, reason: $reason) {
      id
    }
  }
`;
export const REQUEUE = gql`
  mutation RequeueSupportCase($id: ID!, $reason: String!) {
    requeueSupportCase(id: $id, reason: $reason) { id status assignedAdminId }
  }
`;
export const SAVE_EVIDENCE = gql`
  mutation SaveSupportCaseEvidence($id: ID!, $messageId: ID!) {
    saveSupportCaseEvidence(id: $id, messageId: $messageId)
  }
`;
export type Admin = { id: string; name: string };

export type SupportCaseRow = {
  id: string;
  issueLabel: string;
  status: "QUEUED" | "ASSIGNED" | "RESOLVED";
  priority: number;
  createdAt: string;
  assignedAdminId?: string;
  bookingId?: string;
  bookingCode?: string | null;
  tripId?: string;
  subject: {
    departure: string;
    pickup?: string;
    dropoff?: string;
    role: string;
  };
};
export type TimelineEntry = {
  kind: string;
  occurredAt: string;
  planned: boolean;
  actorRole: ConductRole | null;
  note: string | null;
};
export type SupportCaseDetail = SupportCaseRow & {
  subjectTripId?: string | null;
  bookingStatus?: string | null;
  reporterId: string;
  prompt: string;
  answer: string;
  photoUrls?: string[];
  photoLinksUnavailable?: boolean;
  callbackPhone?: string;
  handlingIssueKey: string;
  conductSubjectId?: string | null;
  conductSubjectName?: string | null;
  conductSubjectStatus?: UserStatus | null;
  conductDecision?: { id: string; code: string; title: string; delta: number; reversed: boolean } | null;
  conductGuidance: { reportedRole: ConductRole | null; note: string; rules: Array<ConductRule & { topicLabel: string }> };
  reporterName?: string;
  finalizedFare?: string;
  receiptConfirmedAt?: string;
  relatedCaseIds: string[];
  timeline: TimelineEntry[];
  messages: Evidence[];
  savedEvidence: Evidence[];
  relatedBookings: Array<{
    id: string;
    passengerName: string;
    pickup: string;
    dropoff: string;
    plannedPickupAt: string;
  }>;
  history: Array<{
    actorId: string;
    kind: string;
    createdAt: string;
    response?: string;
    internalNote?: string;
    relatedCaseId?: string;
  }>;
};
export type Evidence = {
  id: string;
  senderId?: string;
  body?: string;
  createdAt: string;
};

export const SUPPORT_CASE_STATUS = {
  QUEUED: "Đã tiếp nhận",
  ASSIGNED: "Đang xử lý",
  RESOLVED: "Đã có kết quả",
};
