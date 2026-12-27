import { Suspense } from "react";
import { TableSkeleton } from "@/components/ui/misc";
import { recordId } from "@/lib/work-queue";
import { SupportWorkspace } from "./workspace";

type Props = { searchParams: Promise<{ case?: string | string[]; report?: string | string[] }> };

export default function SupportPage({ searchParams }: Props) {
  return <Suspense fallback={<TableSkeleton />}><Selected searchParams={searchParams} /></Suspense>;
}

async function Selected({ searchParams }: Props) {
  const params = await searchParams;
  const caseId = recordId(params.case), reportId = recordId(params.report);
  return <SupportWorkspace key={caseId ?? reportId} initialCaseId={caseId} initialReportId={reportId} />;
}
