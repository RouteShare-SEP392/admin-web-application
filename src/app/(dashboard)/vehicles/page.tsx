import Link from "next/link";
import { PageHeader } from "@/components/ui/misc";
import { isExistingApiMocked } from "@/lib/mock-mode";
import { VehicleDirectory } from "./view";

export default function VehiclesPage() {
  return <>
    <PageHeader title="Quản lý phương tiện" description="Tra cứu xe, chủ xe, trạng thái và lịch sử." mocked={isExistingApiMocked()} />
    <Link href="/verifications/vehicles" className="mb-4 inline-block text-brand-700 underline">Mở hàng chờ xét duyệt phương tiện</Link>
    <VehicleDirectory />
  </>;
}
