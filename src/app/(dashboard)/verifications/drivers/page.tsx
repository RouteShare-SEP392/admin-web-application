import type { Metadata } from "next";
import { Suspense } from "react";
import { TableSkeleton } from "@/components/ui/misc";
import { recordId } from "@/lib/work-queue";
import { DriverVerificationsView } from "./view";

export const metadata: Metadata = { title: "Xét duyệt tài xế" };

type Props = { searchParams: Promise<{ id?: string | string[] }> };

export default function DriverVerificationsPage({ searchParams }: Props) {
  return <Suspense fallback={<TableSkeleton />}><Selected searchParams={searchParams} /></Suspense>;
}

async function Selected({ searchParams }: Props) {
  const id = recordId((await searchParams).id);
  return <DriverVerificationsView key={id} initialId={id} />;
}
