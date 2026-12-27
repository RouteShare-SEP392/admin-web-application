import type { Metadata } from "next";
import { WorkQueue } from "./work-queue";

export const metadata: Metadata = { title: "Việc cần xử lý" };

export default function HomePage() {
  return <WorkQueue />;
}
