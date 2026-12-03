import type { Metadata } from "next";
import { Suspense } from "react";
import { ViolationsView } from "./view";

export const metadata: Metadata = { title: "Phản ánh và điểm tuân thủ" };

export default function ViolationsPage() {
  return <Suspense fallback={<p role="status">Đang tải trang vi phạm…</p>}><ViolationsView /></Suspense>;
}
