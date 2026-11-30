export const ADMIN_MODULES = [
  { slug: "bookings", title: "Đặt chỗ", description: "Tra cứu mã đặt chỗ, đoạn đường, hành khách và trạng thái." },
  { slug: "payments", title: "Thu tiền & đối soát", description: "Đối chiếu giá đã chốt, phí nền tảng và xác nhận thu." },
  { slug: "reviews", title: "Đánh giá", description: "Tra cứu nhận xét theo mã đặt chỗ và vai trò được đánh giá." },
  { slug: "notifications", title: "Thông báo", description: "Tra cứu tiêu đề, người nhận và trạng thái đã đọc trong hộp thư." },
  { slug: "audit", title: "Nhật ký quản trị", description: "Tra cứu xét duyệt, hỗ trợ, tuân thủ và thay đổi cấu hình đã ghi nhận." },
] as const;

export type AdminModule = (typeof ADMIN_MODULES)[number];
