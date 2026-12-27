import type { Metadata } from "next";
import { Suspense } from "react";
import { TableSkeleton } from "@/components/ui/misc";
import { recordId } from "@/lib/work-queue";
import { VehicleVerificationsView } from "./view";

export const metadata: Metadata = { title: "Duyệt giấy tờ xe" };

type Props = { searchParams: Promise<{ id?: string | string[] }> };

export default function VehicleVerificationsPage({ searchParams }: Props) {
  return <Suspense fallback={<TableSkeleton />}><Selected searchParams={searchParams} /></Suspense>;
}

async function Selected({ searchParams }: Props) {
  const id = recordId((await searchParams).id);
  return <VehicleVerificationsView key={id} initialId={id} />;
}
