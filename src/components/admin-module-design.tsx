"use client";

import { PageHeader } from "@/components/ui/misc";
import type { AdminModule } from "@/lib/admin-modules";
import { OperationalRecords } from "./operational-records";
import Link from "next/link";

export function AdminModuleDesign({ module }: { module: AdminModule }) {
  return <>
    <PageHeader title={module.title} />
    {module.slug === "audit" ? (
      <div className="mb-4 flex flex-wrap items-center gap-3 text-sm text-muted">
        <p>Phạm vi hiện có gồm quyết định xét duyệt gần nhất của mỗi hồ sơ, thao tác hỗ trợ, báo cáo hội thoại, quy tắc và quyết định tuân thủ và thay đổi cấu hình đã ghi nhật ký.</p>
        <Link href="/trip-operations" className="font-medium text-brand-700 hover:underline">Xem lịch sử chuyến và lịch định kỳ</Link>
      </div>
    ) : null}
    <OperationalRecords section={module.slug} />
  </>;
}
