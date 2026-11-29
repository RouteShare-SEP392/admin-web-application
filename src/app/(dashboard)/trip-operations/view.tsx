"use client";
import { RecurringTemplates } from "@/components/trip-operations/recurring-templates";
import { RecurringEnrollmentChanges } from "@/components/trip-operations/recurring-enrollment-changes";
import { RecurringTemplateChanges } from "@/components/trip-operations/recurring-template-changes";
import { useState } from "react";
import Link from "next/link";
import { TripChangeAudit } from "@/components/trip-operations/trip-change-audit";
import { RecurringBatchAudit } from "@/components/trip-operations/recurring-batch-audit";
import { RecurringWorkAudit } from "@/components/trip-operations/recurring-work-audit";
import { useSearchParams } from "next/navigation";
import { CalendarDays, FileClock, GitCompareArrows, Layers, ListChecks, Users } from "lucide-react";
import { PageHeader } from "@/components/ui/misc";
import { Input } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
export function TripOperationsView() {
  const params = useSearchParams();
  const [driverId, setDriverId] = useState("");
  const [applied, setApplied] = useState("");
  const [error, setError] = useState("");
  const [section, setSection] = useState("templates");
  const templateId = params.get("templateId") ?? undefined;
  const filter = {
    ...(applied ? { driverId: applied } : {}),
    ...(templateId ? { templateId } : {}),
  };
  return (
    <div className="space-y-5">
      <Link href="/trips" className="text-brand-700">
        ← Danh sách chuyến
      </Link>
      <PageHeader title="Lịch định kỳ & thay đổi" />
      <div className="flex flex-wrap gap-3">
        <Input
          aria-label="Mã tài xế"
          placeholder="Mã tài xế (tùy chọn)"
          value={driverId}
          onChange={(e) => setDriverId(e.target.value)}
          className="max-w-md"
        />
        <Button variant="secondary"
          onClick={() => {
            const id = driverId.trim();
            if (id && !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) {
              setError("Mã tài xế không hợp lệ.");
              return;
            }
            setError("");
            setApplied(id);
          }}
        >
          Lọc
        </Button>
      </div>
      {error && <p role="alert" className="text-red-600">{error}</p>}
      {applied || templateId ? (
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
          {applied ? <span className="break-all">Tài xế · {applied}</span> : null}
          {templateId ? <span className="break-all">Mẫu · {templateId}</span> : null}
          {applied ? <Button size="sm" variant="ghost" onClick={() => { setDriverId(""); setApplied(""); setError(""); }}>Bỏ lọc tài xế</Button> : null}
          {templateId ? <Link href="/trip-operations" className="text-brand-700 hover:underline">Bỏ lọc mẫu</Link> : null}
        </div>
      ) : null}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,12rem)_minmax(0,1fr)]"><nav className="flex flex-wrap gap-1 lg:flex-col" aria-label="Tra cứu lịch định kỳ">{[{ id: "templates", title: "Mẫu định kỳ", icon: CalendarDays }, { id: "changes", title: "Thay đổi chuyến", icon: GitCompareArrows }, { id: "history", title: "Lịch sử mẫu", icon: FileClock }, { id: "enrollments", title: "Lịch sử đăng ký", icon: Users }, { id: "work", title: "Thực thi tác vụ", icon: ListChecks }, { id: "batches", title: "Đợt đăng chuyến", icon: Layers }].map(({ id, title, icon: Icon }) => <button key={id} type="button" aria-pressed={section === id} onClick={() => setSection(id)} className={`rs-settings-tab flex shrink-0 items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm ${section === id ? "bg-white font-semibold text-brand-800 shadow-sm ring-1 ring-line" : "text-muted hover:bg-white"}`}><Icon className="size-4" aria-hidden />{title}</button>)}</nav><div key={`${section}-${applied}-${templateId}`} className="rs-record-enter min-w-0">
      {section === "templates" ? <RecurringTemplates
        key={`templates-${applied}-${templateId}`}
        filter={filter}
      /> : section === "changes" ? <TripChangeAudit
        key={`changes-${applied}-${templateId}`}
        filter={filter}
      /> : section === "history" ? <RecurringTemplateChanges filter={filter} /> : section === "enrollments" ? <RecurringEnrollmentChanges filter={filter} /> : section === "work" ? <RecurringWorkAudit filter={filter} /> : <RecurringBatchAudit
        key={`batches-${applied}-${templateId}`}
        filter={filter}
      />}
      </div></div>
    </div>
  );
}
