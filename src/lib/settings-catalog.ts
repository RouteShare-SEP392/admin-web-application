export const SETTINGS_CATALOG = {
  bookingPickupSurchargeVnd: {
    label: "Phụ phí đón khách",
    unit: "đ/lượt đặt",
    group: "Giá và phí",
    min: 0,
    max: 2147483647,
    effect: "Áp dụng cho đặt chỗ mới có xác nhận phụ phí. Nhập 0 để tắt. Tài xế nhận toàn bộ khi khách đã lên xe.",
  },
  walletMinPublicationBalanceVnd: { label: "Số dư tối thiểu để đăng chuyến", unit: "đ", group: "Giá và phí", min: 0, max: 2147483647, effect: "Áp dụng cho chính sách ví mới; không giữ tiền và không đổi chuyến đã đăng." },
  walletMinWithdrawalVnd: { label: "Số tiền tối thiểu khi rút một phần", unit: "đ", group: "Giá và phí", min: 1, max: 2147483647, effect: "Không áp dụng khi rút toàn bộ số dư khả dụng." },
  platformFeePercent: { label: "Tỷ lệ phí nền tảng", unit: "%", group: "Giá và phí", min: 0, max: 100, step: "0.01", effect: "Áp dụng khi đăng chuyến mới, kể cả chuyến định kỳ. Không thay đổi phí của chuyến đã đăng." },
  minCostPerKm: { label: "Mức chia sẻ tối thiểu mỗi km", unit: "đ/km", group: "Giá và phí", min: 0.01, step: "any", effect: "Kiểm tra mức chia sẻ khi đăng chuyến mới; không sửa giá đã chốt." },
  maxCostPerKm: { label: "Mức chia sẻ tối đa mỗi km", unit: "đ/km", group: "Giá và phí", min: 0.01, step: "any", effect: "Phải lớn hơn hoặc bằng mức tối thiểu." },
  defaultSearchRadiusMeters: { label: "Bán kính tìm mặc định", unit: "m", group: "Tìm chuyến", min: 500, max: 5000, effect: "Dùng khi yêu cầu tìm kiếm không chỉ định bán kính; trần an toàn cố định 5.000 m." },
  defaultSearchTimeWindowMinutes: { label: "Khoảng thời gian tìm chuyến", unit: "phút", group: "Tìm chuyến", min: 15, max: 360, effect: "Tìm trong khoảng trước và sau giờ đã chọn; không đổi giờ đón của đặt chỗ đã có." },
  bestMatchRadiusMeters: { label: "Bán kính ưu tiên chuyến phù hợp", unit: "m", group: "Tìm chuyến", min: 500, max: 5000, effect: "Cả điểm đón và điểm trả phải cách tuyến không quá ngưỡng này để có nhãn Phù hợp nhất. Không mở rộng bán kính tìm." },
  meetingStopSuggestionLimit: { label: "Số điểm hẹn gợi ý mỗi đầu", unit: "điểm", group: "Tìm chuyến", min: 1, max: 6, effect: "Gồm điểm đang chọn. Khách có thể xem tất cả điểm hợp lệ." },
  searchTripLimit: { label: "Số chuyến tối đa trả về", unit: "chuyến", group: "Tìm chuyến", min: 1, max: 100, effect: "Giới hạn số chuyến phù hợp trong mỗi lần tìm kiếm." },
  minDepartureLeadMinutes: { label: "Thời gian tối thiểu trước khởi hành", unit: "phút", group: "Lịch trình", min: 1, max: 1440, effect: "Kiểm tra đăng chuyến mới; không dời lịch chuyến hiện có." },
  maxWaypointDistanceMeters: { label: "Khoảng cách điểm dừng tối đa", unit: "m", group: "Lịch trình", min: 100, max: 5000, effect: "Nhập 0 để bỏ giới hạn khoảng cách. Nhập 100–5.000 m để giới hạn theo tuyến gốc." },
  maxStopWaitMinutes: { label: "Thời gian dừng tối đa", unit: "phút", group: "Lịch trình", min: 1, max: 1440, effect: "Giới hạn cho lịch dừng mới; giữ nguyên lịch đã lưu." },
  tripScheduleChangeToleranceMinutes: { label: "Ngưỡng thay đổi giờ khởi hành", unit: "phút", group: "Lịch trình", min: 0, max: 2147483647, effect: "Backend đánh giá tác động khi sửa giờ; không tự hủy hoặc sửa chuyến." },
  activeUploadSeconds: { label: "Chu kỳ gửi vị trí", unit: "giây", group: "Vị trí chuyến đang chạy", min: 5, max: 60, effect: "Mobile sử dụng khi đồng bộ cấu hình theo dõi; không phải định vị nền." },
  activeStationarySeconds: { label: "Chu kỳ khi đứng yên", unit: "giây", group: "Vị trí chuyến đang chạy", min: 5, max: 60, effect: "Không nhỏ hơn chu kỳ đang di chuyển, phải nhỏ hơn tuổi GPS tối đa." },
  activeViewerPollSeconds: { label: "Chu kỳ tải vị trí", unit: "giây", group: "Vị trí chuyến đang chạy", min: 5, max: 60, effect: "Chu kỳ cho người có quyền xem vị trí trong chuyến đang chạy." },
  activeGpsMaxAgeSeconds: { label: "Tuổi vị trí tối đa", unit: "giây", group: "Vị trí chuyến đang chạy", min: 10, max: 120, effect: "Vị trí cũ không được dùng làm bằng chứng hiện tại." },
  activeGpsFutureSkewSeconds: { label: "Độ lệch thời gian GPS", unit: "giây", group: "Vị trí chuyến đang chạy", min: 1, max: 10, effect: "Giới hạn timestamp thiết bị đi trước giờ máy chủ." },
  activeGpsAccuracyMeters: { label: "Sai số GPS cho phép", unit: "m", group: "Vị trí chuyến đang chạy", min: 5, max: 100, effect: "Bộ lọc chất lượng vị trí; không được lớn hơn bán kính đến điểm/lệch tuyến." },
  activeProximityMeters: { label: "Khoảng cách xác nhận đến điểm", unit: "m", group: "Vị trí chuyến đang chạy", min: 50, max: 500, effect: "Kiểm tra đến điểm, lên/xuống xe và hoàn thành; không tự xác nhận lên xe." },
  activeOffRouteMeters: { label: "Ngưỡng lệch tuyến", unit: "m", group: "Vị trí chuyến đang chạy", min: 50, max: 500, effect: "Đánh giá độ tin cậy tiến độ/ETA; không kết luận vi phạm từ GPS." },
  activePassedPickupMeters: { label: "Ngưỡng qua điểm đón", unit: "m", group: "Vị trí chuyến đang chạy", min: 50, max: 500, effect: "Backend kiểm tra tiến độ và chất lượng GPS trước khi xử lý yêu cầu." },
  repeatPassengerDiscountMaxPercent: { label: "Giảm tối đa cho khách quen", unit: "%", group: "Giá và phí", min: 5, max: 100, effect: "Giới hạn mức giảm tài xế có thể đặt cho khách quen." },
  tripEditCutoffMinutes: { label: "Ngừng cho sửa trước giờ khởi hành", unit: "phút", group: "Lịch trình", min: 0, max: 2147483647, effect: "Chặn sửa sát giờ theo cả giờ đã đăng và giờ mới. Hủy chuyến là thao tác riêng." },
  scheduleConflictBufferMinutes: { label: "Thời gian nghỉ giữa hai chuyến", unit: "phút", group: "Chuyến định kỳ", min: 0, max: 2147483647, effect: "Tính từ giờ đến dự kiến tới giờ xuất phát tiếp theo của tài xế hoặc xe." },
  maxRecurringTimeSlotsPerDay: { label: "Số khung giờ tối đa mỗi ngày", unit: "khung giờ", group: "Chuyến định kỳ", min: 1, max: 2147483647, effect: "Áp dụng khi tạo, sửa hoặc đăng lịch định kỳ." },
  recurringPassengerPriorityMinutes: { label: "Thời gian ưu tiên hành khách", unit: "phút", group: "Chuyến định kỳ", min: 1, max: 2147483647, effect: "Thời hạn ưu tiên khi chuyến định kỳ được đăng." },
  recurringDriverCheckLocalTime: { label: "Giờ kiểm tra lịch hằng ngày", unit: "", group: "Chuyến định kỳ", effect: "Giờ Việt Nam, theo định dạng 24 giờ." },
  recurringDriverReminderLeadMinutes: { label: "Thời gian báo trước cho tài xế", unit: "phút", group: "Chuyến định kỳ", min: 1, max: 10080, effect: "Ngưỡng nhắc tài xế khi lịch đã đăng sắp hết." },
  recurringDriverReminderExpiryMinutes: { label: "Thời hạn lời nhắc tài xế", unit: "phút", group: "Chuyến định kỳ", min: 1, max: 10080, effect: "Thời gian lời nhắc còn hiệu lực." },
  bookingChatSendGraceMinutes: { label: "Thời gian được gửi thêm tin", unit: "phút", group: "Tin nhắn đặt chỗ", min: 0, max: 2147483647, effect: "Khoảng thời gian còn được nhắn sau khi cuộc trò chuyện kết thúc theo nghiệp vụ đặt chỗ." },
  chatMessageRetentionDays: { label: "Thời gian lưu tin nhắn", unit: "ngày", group: "Tin nhắn đặt chỗ", min: 1, max: 10000, effect: "Dùng để xác định tin nhắn đủ điều kiện dọn dẹp theo chính sách lưu trữ." },
} satisfies Record<string, { label: string; unit: string; group: string; min?: number; max?: number; step?: string; effect: string }>;
export type SettingKey = keyof typeof SETTINGS_CATALOG;
export type SettingsValues = Record<Exclude<SettingKey, "recurringDriverCheckLocalTime">, number> & { recurringDriverCheckLocalTime: string };
export const SETTING_KEYS = Object.keys(SETTINGS_CATALOG) as SettingKey[];
export function validateSettings(values: SettingsValues): string | null {
  for (const key of SETTING_KEYS) {
    if (key === "recurringDriverCheckLocalTime") {
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(values[key])) return "Nhập giờ kiểm tra lịch theo định dạng HH:mm.";
      continue;
    }
    const rule: { min: number; max?: number; step?: string } = SETTINGS_CATALOG[key];
    const value = values[key];
    if (!Number.isFinite(value) || (value < rule.min && !(key === "maxWaypointDistanceMeters" && value === 0)) || (rule.max !== undefined && value > rule.max) || (!rule.step && !Number.isInteger(value))) return `${SETTINGS_CATALOG[key].label}: giá trị ngoài giới hạn cho phép.`;
  }
  if (Math.abs(values.platformFeePercent * 100 - Math.round(values.platformFeePercent * 100)) > 1e-7) return "Phí nền tảng chỉ được có tối đa hai chữ số thập phân.";
  if (values.minCostPerKm > values.maxCostPerKm) return "Mức chia sẻ tối thiểu không được lớn hơn tối đa.";
  if (values.activeStationarySeconds < values.activeUploadSeconds || values.activeGpsMaxAgeSeconds <= values.activeStationarySeconds) return "Chu kỳ đứng yên phải ≥ chu kỳ gửi và < tuổi GPS tối đa.";
  if (values.activeProximityMeters < values.activeGpsAccuracyMeters || values.activeOffRouteMeters < values.activeGpsAccuracyMeters) return "Bán kính đến điểm/lệch tuyến không được nhỏ hơn sai số GPS.";
  return null;
}
