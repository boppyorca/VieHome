# Brief — Tab "Tổng quan" (Homeboard)

> Bước 1 của quy trình Taste: dữ kiện trước, phong cách sau. Không dùng tính từ kiểu "hiện đại", "premium".
> Mục nào ghi **[CẦN CHỐT]** là giả định — chủ dự án xác nhận trước khi dựng.

## 1. Bối cảnh

- **Người dùng:** chủ trọ, quản lý 1 → nhiều dãy trọ (thiết kế cho tới ~500 khách thuê).
- **Lúc mở app:** đầu/giữa/cuối kỳ thu tiền; thường cầm máy một tay, đứng ở hành lang, có thể đang ngoài trời, mạng chập chờn (app là local-first).
- **Câu hỏi màn này phải trả lời trong 3 giây:** *"Kỳ này tôi còn phải làm gì, và đã thu được bao nhiêu?"*

## 2. Vị trí trong app

- Tab thứ **5**, đặt **đầu tiên** bên trái: `Tổng quan · Phòng · Chốt & Thu · Hoá đơn · Tài khoản`.
- Route mới: `src/app/(tabs)/home.tsx` (khai báo `Tabs.Screen name="home"` đầu tiên trong `(tabs)/_layout.tsx`).
- Đổi điểm vào sau đăng nhập từ `/(tabs)/rooms` → `/(tabs)/home` ở: `welcome.tsx` (2 chỗ), `login.tsx` (3 chỗ), `setup.tsx` (1 chỗ).
- `typedRoutes: true` → chạy `npm run typecheck` sau khi thêm route.
- Tab bar 5 mục trên màn 320 px: mỗi mục ~64 px → nhãn tối đa ~9 ký tự ở cỡ hiện tại. "Chốt & Thu" sát giới hạn — kiểm tra ở 320.

## 3. Hành động chính

**[CẦN CHỐT]** Đề xuất: **một nút "việc tiếp theo" thay đổi theo tiến độ kỳ**:

| Tình trạng kỳ | Nút chính | Đi tới |
|---|---|---|
| Còn phòng chưa chốt chỉ số | Đi chốt (N phòng) | `/collect/walk` |
| Đã chốt đủ, còn hoá đơn chưa gửi | Gửi hoá đơn (N) | tab Hoá đơn |
| Đã gửi, còn phòng chưa đóng đủ | Xem N phòng còn nợ | tab Chốt & Thu |
| Tất cả xong | (không có nút chính) — hiện trạng thái "Đã xong kỳ này" | — |

Chỉ **một** nút chính trên màn hình đầu. Mọi lối tắt khác là nút phụ.

## 4. Khối nội dung (theo thứ tự từ trên xuống)

Mỗi khối ghi rõ nguồn dữ liệu — **không bịa số, không tính tiền inline** (luật `src/app/AGENTS.md`: chỉ đọc field của `RoomCycle` hoặc gọi `@/utils/pricing`).

1. **Đầu trang**
   - Lời chào ngắn + nhãn kỳ hiện tại (`cycle.cycleLabel` của kỳ đang mở phổ biến nhất).
   - `HouseFilterBar` — mọi số liệu bên dưới lọc theo `selectedHouseId`, **phải xử lý `'unassigned'`**.
   - `SyncStatusBanner` đã nằm ở layout tabs — không lặp lại.

2. **Việc cần làm** (thẻ ưu tiên, chỉ hiện mục có N > 0)
   - Phòng chưa chốt chỉ số — cycles `status === 'open'`, room `occupied`, `!isCycleMeterComplete(c, room, account)` (dùng lại logic của `(tabs)/_layout.tsx`, nên tách thành hook chung).
   - Hoá đơn đã chốt nhưng chưa gửi — `isCycleMeterComplete && !c.invoiceSent`.
   - Phòng còn nợ — `c.invoiceSent && c.paidAmount < c.totalAmount`.
   - Giao dịch chờ gán phòng — `unmatchedTransfers` có `assignedCycleId === null && !dismissed`.
   - Thay đổi đồng bộ bị từ chối — outbox `status === 'rejected'` (nếu banner chưa đủ nổi bật).
   - Hợp đồng sắp hết / đã hết — `getContractStatus(room.contractUntil)`.

3. **Thu tiền kỳ này**
   - Đã thu / Phải thu: tổng `paidAmount` / tổng `totalAmount` của các kỳ đang mở → `formatVnd`.
   - Thanh tiến độ + số phòng đã đóng đủ / tổng phòng đang thuê.
   - Chạm vào → `/collect/revenue`.

4. **Tình trạng phòng**
   - 4 con số: Đang thuê · Phòng trống · Sắp hết HĐ · Hết HĐ (cùng định nghĩa với bộ lọc của `(tabs)/rooms.tsx`).
   - Chạm từng số → tab Phòng với bộ lọc tương ứng **[CẦN CHỐT: có truyền param lọc không]**.

5. **Lối tắt** (nút phụ, tối đa 3): Đi chốt lần lượt · Thêm phòng (`/room/new`) · Doanh thu.

## 5. Các trạng thái bắt buộc

| Trạng thái | Nội dung |
|---|---|
| Chưa có nhà/phòng nào | Một câu giải thích + nút "Thêm dãy trọ đầu tiên" (`/houses/new`) |
| Chế độ Demo | Nhãn "Dữ liệu demo" rõ ràng + lối đăng nhập để dùng thật |
| Đang tải lần đầu | Skeleton đúng hình khối, không spinner giữa màn |
| Offline / đang đồng bộ | Dựa vào `SyncStatusBanner`; số liệu vẫn hiển thị từ local |
| Mọi việc đã xong | "Đã xong kỳ này" + tổng đã thu; không để khoảng trống |
| Bộ lọc nhà không có phòng | Nói rõ là do bộ lọc, có nút bỏ lọc |

## 6. Nội dung chữ (viết trước khi dựng)

- Giọng: ngắn, trực tiếp, xưng "bạn"; động từ đứng đầu nút ("Đi chốt", "Gửi hoá đơn").
- Số tiền luôn qua `formatVnd`; số phòng luôn kèm đơn vị ("3 phòng").
- Không có chữ placeholder, không có số mẫu trên bản build thật.
- Chuỗi dài để test: tên nhà "Dãy trọ Nguyễn Thị Minh Khai – Khu B", số tiền 1.234.567.890 đ.

## 7. Hệ thiết kế (dựng từ một hệ thống duy nhất)

Màn này **chỉ dùng token**, không viết cứng hex / fontSize. Trước khi dựng, theme cần có (lấy từ Welcome/Login đã chốt):

- Màu thương hiệu: navy `#151733`, ocean `#184A78` → thêm `brand`, `brandAccent` vào `AppPalette` (kèm bản dark).
- Chữ tiêu đề: serif (Georgia / serif) cho tiêu đề lớn; thân bài dùng font hệ thống.
- Nút chính: pill cao 54, bo tròn hoàn toàn; bottom sheet bo 24.
- Thang cỡ chữ và bo góc: xem `docs/ui/checklist-ui.md` mục A.

## 8. Prompt thiết kế (imagegen-frontend-mobile)

```
Dùng skill imagegen-frontend-mobile.
App: Viehome — quản lý nhà trọ cho chủ trọ Việt Nam. Ngôn ngữ giao diện: tiếng Việt.
Tham chiếu bắt buộc: ảnh Welcome và Login đính kèm (navy #151733, ocean #184A78,
tiêu đề serif, nút pill).
Tạo 5 màn nhất quán, iPhone 390×844, light mode: Tổng quan, Phòng, Chốt & Thu,
Hoá đơn, Tài khoản; tab bar 5 mục.
Màn Tổng quan theo docs/ui/brief-home.md (mục 3–5). Dùng đúng số liệu mẫu:
20 phòng, 14 đang thuê, 6 phòng chưa chốt, đã thu 18.400.000 đ / 42.750.000 đ.
```

(Số liệu mẫu ở trên chỉ dùng cho ảnh thiết kế — khớp với chế độ Demo 20 phòng.)

## 9. Xong khi nào

- [ ] Qua toàn bộ checklist `docs/ui/checklist-ui.md` (mức P0, P1) ở 320 / 390 px, light + dark.
- [ ] Đã test 6 trạng thái ở mục 5.
- [ ] `npm run lint:dir -- "src/app/(tabs)"` và `npm run typecheck` sạch.
- [ ] Báo cáo review cuối cùng theo mẫu ở cuối checklist.
