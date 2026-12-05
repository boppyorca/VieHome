# Viehome — Hệ Thống Quản Lý Nhà Trọ & Phòng Trọ Thông Minh

**Viehome** là ứng dụng quản lý nhà trọ / phòng trọ **Local-First + Cloud Sync**, xây dựng bằng **Expo + React Native + TypeScript + `expo-router` + Supabase + Vercel**, hướng tới vận hành ổn định cho nhiều dãy trọ (~500+ khách thuê) trên cả **Expo Go (iOS/Android)** và **Expo Web**.

---

## Kiến trúc tổng quan

- **Mô hình dữ liệu**: `1 User = 1 Chủ trọ` (`user_id = auth.uid()` RLS trên toàn bộ bảng Supabase).
- **Offline-First & Outbox Queue**: Dữ liệu hoạt động tức thì trên `AsyncStorage`; khi đăng nhập Cloud, mọi thay đổi đi qua hàng đợi **Outbox Mutation** tuần tự, có banner trạng thái và cơ chế **Thử lại / Bỏ qua** khi có xung đột hoặc mất mạng.
- **Di chuyển dữ liệu lần đầu**: Cho phép trải nghiệm **Chế độ Offline / Demo 20 phòng** trước khi đăng nhập; khi đăng nhập lần đầu vào tài khoản Cloud trống, hệ thống tự làm sạch dữ liệu demo hoặc âm thầm đồng bộ dữ liệu thật lên Cloud.

---

## Tính năng chính

### 1. Quản lý Nhà trọ, Phòng & Hợp đồng
- **Đa dãy trọ**: Thêm/sửa/lưu trữ nhiều dãy trọ, lọc nhanh toàn app, chuyển phòng giữa các nhà trọ, cấu hình STK nhận tiền riêng cho từng nhà.
- **Quản lý phòng & khách thuê**: Phân tầng, tìm kiếm theo mã phòng / tên khách / SĐT, lọc theo trạng thái (`Đang thuê`, `Phòng trống`, `Sắp hết HĐ`, `Hết HĐ`), nhập SĐT từ Danh bạ, quản lý tiền cọc, phụ phí động (`Rác`, `Wifi`, `Gửi xe`...), giảm giá.
- **Cho thuê lại (`Relet`) & Trả phòng (`Vacate`)**: Hỗ trợ hoàn cọc và khấu trừ công nợ khi khách trả phòng.

### 2. Chốt chỉ số Điện Nước, Gemini Vision OCR & Anomaly Guard
- **Chốt lẻ & Đi chốt lần lượt (`Walk mode`)**: Đi dọc hành lang chốt liên tiếp các phòng chưa hoàn tất.
- **Gemini 2.0 Flash Vision OCR** (`supabase/functions/meter-ocr`): Nén ảnh đồng hồ trên thiết bị (~80–120 KB), tải lên Supabase Storage (tự động giữ tối đa 6 kỳ gần nhất mỗi phòng) và tự động nhận diện chỉ số điện/nước.
- **Anomaly Guard**: Tự động cảnh báo vàng (không chặn lưu) khi mức tiêu thụ bằng `0` hoặc vượt `200%` trung bình 3 kỳ gần nhất.
- **Biểu giá chuẩn Việt Nam**:
  - **Điện**: Giá cố định, Bậc thang 5 bậc EVN (từ 11/2026), Bậc thang 6 bậc EVN cũ, Toàn bộ theo bậc 3 (hỗ trợ định mức theo đầu người & ghi đè riêng từng phòng).
  - **Nước**: Theo m³, Bậc thang TP.HCM (theo đầu người), Bậc thang Hà Nội (theo m³), Nước khoán tháng (kèm `% Thoát nước` và `% VAT`).

### 3. Mở kỳ hàng loạt & Đóng băng hoá đơn
- **Mở kỳ mới cho cả nhà trọ**: Xem trước danh sách phòng đã chốt đủ chỉ số (**Meter Complete**) và phòng chưa đủ chỉ số; chỉ mở kỳ mới cho phòng đã đủ chỉ số, chuyển tiếp **Nợ kỳ trước (`Prior Debt`)** hoặc **Tiền trả trước (`Prepaid Credit`)** khi khách chuyển dư.
- **Đánh dấu đã gửi hàng loạt**: Chuyển nhanh nhiều hoá đơn đã chốt sang trạng thái *Đã gửi*.

### 4. Public Invoice Link (`/p/[token]`), VietQR & SePay Webhook
- **Trang hoá đơn công khai (`/p/[token]`)**: Khách thuê xem chi tiết hoá đơn không cần đăng nhập (giao diện Fintech Sticky-Pay), có nút *"Chỉ số bị lệch? Nhắn Zalo báo chủ trọ"*, tự ẩn mã QR và deeplink sau khi thanh toán đủ.
- **VietQR & Bank App Deeplinks**: Tạo QR chuẩn Napas (`img.vietqr.io`, 40 ngân hàng) và nút mở nhanh app ngân hàng (`dl.vietqr.io`) kèm fallback Copy STK & nội dung chuyển khoản cho Zalo WebView.
- **SePay Webhook tự động đối soát** (`supabase/functions/sepay-webhook`): Sinh mã thanh toán duy nhất (`PT XXXX`) cho mỗi kỳ, xác thực `Authorization: Apikey`, chống trùng giao dịch qua `UNIQUE(sepay_tx_id)`. Giao dịch thiếu mã sẽ vào hộp thư **"Giao dịch chờ gán phòng"** để chủ trọ gán 1 chạm.

### 5. Báo cáo Doanh thu & Xuất Excel (`.xlsx`)
- Thống kê doanh thu cộng gộp nhiều tháng, chia sẻ ảnh phiếu thu / báo cáo (`react-native-view-shot`) và xuất file bảng tính **Excel (`.xlsx`)**.

---

## Cấu trúc thư mục chính

```text
src/
├── app/                # Expo Router screens ((tabs), collect, invoice, p/[token], houses, profile)
├── components/pt/      # Shared UI components (SyncStatusBanner, BatchRolloverModal, InvoiceImageCard, ...)
├── constants/          # Napas bank list (VIET_BANKS + deeplinkAppId), theme colors, FAQ
├── context/            # AuthContext (Supabase Auth) & AppContext (Local state + Outbox queue)
├── services/           # Supabase client, cloudSync, outboxExecutor, meterOcrAndProof, publicInvoice
├── types/              # Canonical TypeScript domain models
└── utils/              # Pricing engine, VietQR, Payment Code parser, Anomaly Guard, Batch Rollover, Excel export
supabase/
├── migrations/         # 0001_initial_schema.sql (Tables, RLS, Storage, Atomic RPCs)
└── functions/          # meter-ocr (Gemini Vision) & sepay-webhook (Auto reconciliation)
```

---

## Cài đặt & Triển khai

### 1. Biến môi trường
Sao chép `.env.example` thành `.env.local` và điền thông tin từ **Supabase Dashboard -> Project Settings -> API**:

```bash
cp .env.example .env.local
```

```env
EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
# Tuỳ chọn cho link chia sẻ từ Mobile:
# EXPO_PUBLIC_APP_URL=https://your-viehome-domain.vercel.app
```

### 2. Chạy Local Development
```bash
npm ci
npm start        # Mở Expo Dev Server (Expo Go / iOS / Android / Web)
npm run web      # Chạy trực tiếp trên trình duyệt
```

### 3. Kiểm tra TypeScript, Lint & Unit Tests
```bash
npm run typecheck
npm run test:dir -- src/utils
npm run lint:dir -- src/utils
```

### 4. Khởi tạo Supabase Backend
1. Chạy toàn bộ file [`supabase/migrations/0001_initial_schema.sql`](supabase/migrations/0001_initial_schema.sql) trong **Supabase SQL Editor**.
2. Deploy 2 Edge Functions và cấu hình secrets trên Supabase:
   - `meter-ocr` (cần secret `GEMINI_API_KEY`)
   - `sepay-webhook` (cần secret `SEPAY_API_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`)

### 5. Deploy Expo Web lên Vercel
Repo đã có sẵn [`vercel.json`](vercel.json) (`npx expo export --platform web --output-dir dist-web` và SPA fallback cho `/p/[token]`). Chỉ cần import repo GitHub vào Vercel và thêm `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY` trong Environment Variables.
