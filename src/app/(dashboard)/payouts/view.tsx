"use client";

import Link from "next/link";
import { Card, EmptyState, PageHeader } from "@/components/ui/misc";

export function PayoutsView() {
  return <>
    <PageHeader title="Chi trả tài xế" />
    <Card>
      <EmptyState title="Chi trả chưa khả dụng" description="Hiện có đối soát khoản thu từ hành khách theo từng đặt chỗ." />
      <div className="border-t border-line px-4 py-3 text-center text-sm">
        <Link href="/operations/payments" className="font-medium text-brand-700 hover:underline">Mở thu tiền và đối soát</Link>
      </div>
    </Card>
  </>;
}
