import { gql, type TypedDocumentNode } from "@apollo/client";

export type ConductRole = "DRIVER" | "PASSENGER";
export const CONDUCT_ROLE_LABEL = { DRIVER: "Tài xế", PASSENGER: "Hành khách", BOTH: "Cả hai" };

export type ConductRule = { active: boolean; version: number; code: string; role: keyof typeof CONDUCT_ROLE_LABEL; title: string; points: number; guidance: string };
export type ConductTopic = { id: string; label: string; rules: ConductRule[] };

export const CONDUCT_CATALOG: TypedDocumentNode<{ adminConductCatalog: ConductTopic[] }> = gql`
  query AdminConductCatalog($includeInactive: Boolean! = false) {
    adminConductCatalog(includeInactive: $includeInactive) { id label rules { active version code role title points guidance } }
  }
`;

export type ConductDecision = {
  id: string;
  title: string;
  code: string;
  topicLabel: string | null;
  delta: number;
  reason: string;
  createdAt: string;
  tripId: string;
  reversedBy: string | null;
};

export const ACCOUNT_CONDUCT: TypedDocumentNode<
  { adminAccountConduct: { balance: number; items: ConductDecision[]; hasMore: boolean } },
  { userId: string; role: ConductRole; page: number }
> = gql`
  query ConductAccount($userId: ID!, $role: ConductAccountRole!, $page: Int!) {
    adminAccountConduct(userId: $userId, role: $role, page: $page) {
      balance hasMore items { id title code topicLabel delta reason createdAt tripId reversedBy }
    }
  }
`;
