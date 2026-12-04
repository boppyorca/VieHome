# Phiếu Trọ — Bản Clone Đầy Đủ Tính Năng (`v4.0.7`)

Ứng dụng quản lý nhà trọ / phòng trọ **Local-First** xây dựng bằng **Expo + React Native + TypeScript + `expo-router`**, tái tạo đầy đủ tính năng từ bản gốc `Phiếu Trọ`.

## Tính năng chính

- **Quản lý đa nhà trọ / dãy trọ**: Thêm nhiều dãy trọ, lọc phòng nhanh ở thanh đầu trang, chuyển phòng sang dãy khác, lưu trữ/khôi phục nhà trọ, cấu hình STK nhận tiền riêng cho từng nhà.
- **Quản lý phòng, khách thuê & hợp đồng**:
  - Phân nhóm phòng theo tầng, tìm kiếm theo mã phòng/tên khách/SĐT, lọc theo trạng thái (`Đang thuê`, `Phòng trống`, `Sắp hết HĐ`, `Hết HĐ`).
  - Đính kèm ảnh phòng (Camera / Thư viện), chọn SĐT Zalo khách trực tiếp từ Danh bạ, quản lý tiền cọc, phụ phí động (`Rác`, `Wifi`, `Gửi xe`...), giảm giá.
  - Đầy đủ luồng **Cho thuê lại** (`Relet`) và **Trả phòng** (`Vacate` — hoàn cọc, trừ nợ vào cọc).
- **Chốt chỉ số điện & nước linh hoạt**:
  - Chốt từng phòng hoặc **Đi chốt lần lượt** (`Walk mode`) qua toàn bộ phòng chưa chốt.
  - Chụp ảnh đồng hồ kèm gợi ý đọc số OCR.
  - **4 chế độ tính Điện**: Cố định từng kWh, Bậc thang 5 bậc EVN mới (từ 11/2026), Bậc thang 6 bậc EVN cũ, Toàn bộ theo bậc 3 (hỗ trợ nhân định mức theo đầu người & tuỳ chỉnh đơn giá từng bậc).
  - **4 chế độ tính Nước**: Theo m³, Bậc thang TP.HCM (theo đầu người), Bậc thang Hà Nội (theo m³), Nước khoán tháng — kèm tuỳ chọn `% Thoát nước` và `% VAT`.
  - Hỗ trợ ghi đè đơn giá điện/nước riêng cho từng phòng.
- **Hoá đơn VietQR & gửi Zalo**:
  - Tự động sinh mã **VietQR** chuẩn Napas (40 ngân hàng Việt Nam) kèm số tiền cần thu và nội dung chuyển khoản chuẩn hoá.
  - Xuất/chia sẻ ảnh PNG phiếu thu (`react-native-view-shot`) hoặc sao chép nội dung hoá đơn & mở thẳng chat **Zalo** của khách.
- **Theo dõi thu tiền & công nợ**:
  - Ghi nhận **Đã thu đủ** hoặc **Đóng 1 phần**.
  - **Mở kỳ tiếp theo**: đóng kỳ hiện tại, lấy chỉ số cuối làm mốc đầu kỳ mới và tự động chuyển số tiền còn thiếu sang **Nợ kỳ trước**.
- **Báo cáo doanh thu & Xuất Excel (`.xlsx`)**:
  - Cộng gộp nhiều tháng tuỳ chọn, chia sẻ ảnh thẻ báo cáo hoặc xuất file bảng tính **Excel (`.xlsx`)** gồm cả sheet tổng hợp tháng và chi tiết từng phòng.
- **Nhắc lịch, Giao diện & Sao lưu**:
  - Nhắc lịch chốt số, thu tiền, hạn hợp đồng (gộp các phòng cùng ngày).
  - Giao diện **Sáng / Tối / Hệ thống**.
  - Bộ **20 phòng demo** dựng sẵn, sao lưu & khôi phục toàn bộ dữ liệu qua JSON.

## Cách chạy ứng dụng

```bash
cd ~/Projects/phieutro-clone

# Chạy Metro Dev Server (quét QR bằng Expo Go hoặc nhấn i / a / w)
npm start

# Chạy trên Web
npm run web

# Chạy trên iOS Simulator
npm run ios

# Chạy trên Android Emulator
npm run android
```
