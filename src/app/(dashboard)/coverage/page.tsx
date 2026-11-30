import Link from "next/link";
import { Card, PageHeader } from "@/components/ui/misc";
import { ADMIN_MODULES } from "@/lib/admin-modules";

const workspace = [
  { title: "Tổng quan", href: "/", description: "Số liệu tài khoản, chuyến đi và hồ sơ chờ xét duyệt." },
  { title: "Người dùng", href: "/users", description: "Tra cứu tài khoản và hồ sơ liên quan." },
  { title: "Xét duyệt tài xế", href: "/verifications/drivers", description: "Hàng chờ giấy tờ và quyết định xét duyệt." },
  { title: "Xét duyệt phương tiện", href: "/verifications/vehicles", description: "Hàng chờ đăng ký phương tiện và quyết định xét duyệt." },
  { title: "Chuyến đi", href: "/trips", description: "Tra cứu lịch trình và bằng chứng đặt chỗ." },
  { title: "Lịch sử hành trình", href: "/journey-history", description: "Chuyến đã hoàn thành, hủy hoặc hết hạn." },
  { title: "Lịch định kỳ & thay đổi", href: "/trip-operations", description: "Lịch sử mẫu, đăng ký, đợt đăng và tác vụ định kỳ." },
  { title: "Phản ánh & điểm tuân thủ", href: "/violations", description: "Tra cứu lịch sử và chính sách tuân thủ." },
  { title: "Yêu cầu hỗ trợ", href: "/support-cases", description: "Quản lý hàng đợi, phân công và công bố kết quả xử lý." },
  { title: "Cấu hình hệ thống", href: "/settings", description: "Tra cứu và cập nhật tham số hệ thống." },
  ...ADMIN_MODULES.map(({ slug, title, description }) => ({ href: `/operations/${slug}`, title, description })),
];

export default function Page() {
  return (
    <>
      <PageHeader title="Các phân hệ quản trị" />
      <Card className="divide-y divide-line">
        {workspace.map(({ href, title, description }) => (
          <div key={href} className="grid gap-1 px-4 py-3 text-sm sm:grid-cols-[minmax(10rem,1fr)_2fr]">
            <Link href={href} className="font-medium text-brand-700 hover:underline">{title}</Link>
            <p className="text-muted">{description}</p>
          </div>
        ))}
      </Card>
    </>
  );
}
