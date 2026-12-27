import Link from "next/link";
import { Card, PageHeader } from "@/components/ui/misc";
import { ADMIN_MODULES } from "@/lib/admin-modules";

const workspace = [
  { title: "Việc cần xử lý", href: "/", description: "Yêu cầu hỗ trợ, chuyến trễ giờ, khoản chưa thu, giao dịch ví và giấy tờ đang chờ." },
  { title: "Tổng quan", href: "/overview", description: "Số liệu hiện tại, xu hướng 7, 30 hoặc 90 ngày và so sánh với kỳ trước." },
  { title: "Người dùng", href: "/users", description: "Tra cứu tài khoản và hồ sơ liên quan." },
  { title: "Xét duyệt tài xế", href: "/verifications/drivers", description: "Hàng chờ giấy tờ và quyết định xét duyệt." },
  { title: "Xét duyệt phương tiện", href: "/verifications/vehicles", description: "Hàng chờ đăng ký phương tiện và quyết định xét duyệt." },
  { title: "Chuyến đi", href: "/trips", description: "Tra cứu lịch trình và bằng chứng đặt chỗ." },
  { title: "Lịch sử hành trình", href: "/journey-history", description: "Chuyến đã hoàn thành, hủy hoặc hết hạn." },
  { title: "Lịch định kỳ & thay đổi", href: "/trip-operations", description: "Lịch sử mẫu, đăng ký, đợt đăng và tác vụ định kỳ." },
  { title: "Phản ánh & điểm tuân thủ", href: "/violations", description: "Quản lý quy tắc, ghi nhận vi phạm và hoàn điểm có lý do." },
  { title: "Yêu cầu hỗ trợ", href: "/support-cases", description: "Tiếp nhận, xác minh và phản hồi yêu cầu sau chuyến hoặc báo cáo hội thoại." },
  { title: "Cấu hình hệ thống", href: "/settings", description: "Tra cứu và cập nhật tham số hệ thống." },
  { title: "Quản lý phương tiện", href: "/vehicles", description: "Đối chiếu thông tin xe và hồ sơ xét duyệt." },
  { title: "Giao dịch ví và đối soát", href: "/payouts", description: "Tra cứu giao dịch và doanh thu đã ghi nhận." },
  { title: "Ví phí tài xế", href: "/driver-fees", description: "Kiểm tra nạp tiền và đối chiếu phí tài xế." },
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
