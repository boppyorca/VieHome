# Nguyên lý UX/UI áp dụng cho Viehome

> Tổng hợp từ 21 nguyên lý UX phổ biến, **lọc và diễn giải cho app quản lý nhà trọ Viehome**.
> Dùng cùng `docs/ui/brief-home.md` (khi dựng) và `docs/ui/checklist-ui.md` (khi review).
> Cột **Checklist** trỏ tới mã quy tắc để kiểm được bằng mắt/lệnh, không chỉ là lý thuyết.

**Người dùng mục tiêu:** chủ trọ, cầm máy một tay, đứng ở hành lang, mạng chập chờn, thao tác lặp lại mỗi tháng.
→ Ưu tiên: **nhanh, ít chạm, khó bấm nhầm, nhìn là biết còn việc gì.**

---

## Mức ưu tiên

| Mức | Nguyên lý | Vì sao với Viehome |
|---|---|---|
| **Bắt buộc** | Fitts · Hick · Doherty · Jacob · Similarity · Tesler · Postel | Thao tác tiền + đứng ngoài hiện trường: bấm nhầm hoặc chờ lâu đều tốn tiền thật |
| **Nên có** | Proximity · Common Region · Miller · Goal-Gradient · Zeigarnik · Von Restorff · Occam · Pareto | Màn nhiều số liệu, cần đọc nhanh và biết còn dở việc gì |
| **Tinh chỉnh** | Serial Position · Peak-End · Uniform Connectedness · Prägnanz · Aesthetic-Usability | Làm app "dễ chịu" sau khi phần cốt lõi đã đúng |
| **Quy trình** | Parkinson | Áp cho cách làm việc, không phải giao diện |

---

## 1. Thao tác chính xác & nhanh

### Fitts's Law — mục tiêu càng to, càng gần thì càng dễ bấm
- **Đã có:** nút pill 54 px, vùng chạm tối thiểu 44 px (`CONTROL.minTouch`), nút chính Tổng quan nằm ngay màn đầu.
- **Cần làm:**
  - Nút hành động chính đặt ở **nửa dưới màn hình** (vùng ngón cái) ở các màn chốt chỉ số, thu tiền.
  - Nút **huỷ / xoá / trả phòng** tách xa nút xác nhận, khác màu, không đặt sát nhau.
  - Chip lọc, icon nhỏ (X, mắt, sao chép STK) phải có `hitSlop` hoặc khung 44 px.
- **Checklist:** D1, B2, D3

### Doherty Threshold — phản hồi dưới ~0,4 giây để người dùng không mất mạch
- **Đã có:** local-first (ghi AsyncStorage tức thì), `SyncStatusBanner` báo đồng bộ.
- **Cần làm:**
  - Mọi nút có trạng thái nhấn (`pressed`) và trạng thái đang xử lý (khoá nút, đổi chữ).
  - OCR đồng hồ (Gemini): hiện ngay ảnh vừa chụp + chỉ báo "Đang đọc số…", cho phép nhập tay song song, không bắt chờ.
  - Lần mở app đầu tiên: skeleton đúng hình khối thay vì spinner giữa màn.
- **Checklist:** D2, D4, E2, E3

### Jacob's Law — người dùng mang thói quen từ app khác sang
- **Đã có:** tab bar dưới, bottom sheet, nút back của hệ điều hành.
- **Cần làm:**
  - Số tiền theo kiểu Việt Nam: `3.500.000 đ` qua `formatVnd`, không tự chế định dạng.
  - Màn thanh toán giống app ngân hàng quen thuộc: QR VietQR + nút "Mở app ngân hàng" + "Sao chép STK".
  - Vuốt để quay lại, kéo xuống để làm mới (danh sách phòng, hoá đơn) — không tự phát minh cử chỉ mới.
- **Checklist:** H2, I2

---

## 2. Ít lựa chọn, rõ ưu tiên

### Hick's Law — càng nhiều lựa chọn, càng lâu quyết định
- **Đã có:** **một** nút chính trên Tổng quan, tự đổi theo tiến độ kỳ; tối đa 3 lối tắt.
- **Cần làm:**
  - Giữ **5 tab**, không thêm. Tính năng mới đi vào màn con, không lên tab bar.
  - Mỗi màn chỉ **một** nút chính nổi bật; hành động khác là nút phụ hoặc vào menu "…".
  - Màn Tài khoản: gom 10 mục cài đặt thành 3–4 nhóm (Thanh toán · Giá điện nước · Dữ liệu · Hỗ trợ).
- **Checklist:** B3, A6

### Occam's Razor — bỏ mọi thứ không cần cho mục tiêu
- **Cần làm:**
  - Form thêm phòng: chỉ bắt buộc **mã phòng + giá thuê**; còn lại có giá trị mặc định, mở rộng khi cần.
  - Không hỏi lại thông tin app đã biết (giá điện nước lấy từ cài đặt nhà, STK lấy từ dãy trọ).
- **Checklist:** H5

### Pareto (80/20) — một phần nhỏ tính năng tạo phần lớn giá trị
- **20% của Viehome:** *chốt chỉ số → gửi hoá đơn → ghi nhận đã thu*. Đây là vòng lặp mỗi tháng.
- **Cần làm:** đầu tư review/sửa theo thứ tự: **Chốt & Thu → Hoá đơn → Phòng → Tài khoản**. Xuất Excel, góp ý, FAQ để sau.

### Von Restorff — thứ khác biệt thì được chú ý
- **Đã có:** chỉ khối "việc tiếp theo" dùng nền thương hiệu (`colors.brand`); phần còn lại là thẻ trắng.
- **Cần làm:**
  - Nền màu đậm **chỉ** cho một thứ quan trọng nhất mỗi màn. Nếu cái gì cũng nổi thì không cái gì nổi.
  - Màu cảnh báo (đỏ/vàng) chỉ cho việc cần xử lý thật: còn nợ, hết hợp đồng, bất thường chỉ số.
- **Checklist:** B3, F4

### Serial Position — mục đầu và cuối được nhớ nhất
- **Đã có:** tab bar: **Tổng quan** đầu, **Tài khoản** cuối.
- **Cần làm:** trong danh sách "Việc cần làm", việc gấp nhất lên đầu; trong menu, thao tác nguy hiểm (xoá, đăng xuất) để cuối và tách riêng.

---

## 3. Bố cục & đọc nhanh

### Law of Proximity — gần nhau = liên quan
- **Cần làm:**
  - Dùng thang khoảng cách `SPACE`: **nhỏ trong nhóm** (4–8), **lớn giữa các nhóm** (16–24).
  - Nhãn nằm sát ô nhập; số tiền nằm sát nhãn của nó ("Đã thu" ngay trên con số).
- **Checklist:** C1, A (token)

### Law of Common Region — cùng khung = cùng nhóm
- **Đã có:** thẻ `surface` + viền `border` + bo `RADIUS.lg` cho từng khối trên Tổng quan.
- **Cần làm:** hoá đơn chia khung rõ: *Tiền phòng & phí* · *Điện* · *Nước* · *Nợ kỳ trước / giảm giá* · *Tổng*.

### Miller's Law — chia nhỏ thông tin (chunking)
- **Đã có:** danh sách phòng gom theo **tầng**.
- **Cần làm:**
  - Không hiện quá ~7 mục cùng cấp không phân nhóm (bộ lọc, mục cài đặt, dòng hoá đơn).
  - Số dài tách nhóm: STK `1903 6789 0123`, mã thanh toán `PT A1B2`, SĐT `0901 234 567`.

### Law of Uniform Connectedness — nối bằng đường/màu = cùng một luồng
- **Cần làm:** thể hiện vòng đời một kỳ bằng **stepper 3 bước** nối liền: *Chốt chỉ số → Gửi hoá đơn → Đã thu* — dùng ở chi tiết phòng và thẻ phòng trong tab Chốt & Thu.

### Law of Similarity — giống nhau = cùng vai trò
- **Đã có:** `src/constants/theme.ts` + `AppPalette`: một kiểu nút chính, một thang cỡ chữ, một thang bo góc.
- **Cần làm:**
  - Cùng trạng thái → cùng màu + cùng icon ở **mọi** màn (Đã thu = xanh lá + ✓, Còn nợ = đỏ + ví…).
  - Dọn ~30 chỗ viết cứng `#FFF` / hex trong các tab về token.
- **Checklist:** A1–A6

### Law of Prägnanz — hình đơn giản thì dễ nhận ra
- **Cần làm:** chỉ dùng một bộ icon (`lucide-react-native`), cùng nét, cùng cỡ (18 trong dòng, 20–22 ở tiêu đề). Không trộn emoji với icon.

### Aesthetic-Usability Effect — đẹp làm người dùng dễ tha thứ, nhưng không thay được dùng tốt
- **Đã có:** Welcome/Login có nhận diện riêng (navy + serif).
- **Lưu ý:** đẹp **không** bù cho tương phản kém hay nút nhỏ. Đã sửa màu `success/warning/danger` để đạt tương phản ≥ 4,5:1.
- **Checklist:** F3

---

## 4. Tự động hoá & nhập liệu

### Tesler's Law — độ phức tạp không mất đi, hãy để hệ thống gánh
Đây là lợi thế lớn nhất của Viehome — tận dụng triệt để:
- **Đã có:** OCR đọc đồng hồ, SePay tự đối soát chuyển khoản, mở kỳ hàng loạt, tự chuyển nợ kỳ trước, biểu giá EVN/nước tự tính.
- **Cần làm:**
  - Điền sẵn chỉ số cũ, gợi ý chỉ số mới từ OCR; người dùng chỉ **xác nhận**.
  - Giao dịch chờ gán: gợi ý phòng khớp số tiền nhất, chủ trọ chỉ chạm 1 lần.
  - Chế độ đi chốt: tự nhảy sang phòng chưa chốt kế tiếp.

### Postel's Law — dễ dãi với đầu vào, chặt chẽ với dữ liệu lưu
- **Cần làm:**
  - Ô tiền nhận `3500000`, `3.500.000`, `3,5tr`, `3tr5` → chuẩn hoá về số nguyên đồng.
  - Ô chỉ số nhận cả `1.234` và `1234`; ô SĐT nhận dấu cách, gạch, `+84`.
  - Bàn phím đúng loại (`number-pad`, `phone-pad`, `email-address`).
  - Lỗi nói **cách sửa** ("Chỉ số mới phải ≥ 1.120"), không chỉ "Không hợp lệ".
- **Checklist:** H5, D5

---

## 5. Động lực & cảm giác hoàn thành

### Goal-Gradient Effect — càng gần đích càng muốn làm xong
- **Đã có:** thanh tiến độ "Thu tiền kỳ này" + "8/14 phòng đã đóng đủ".
- **Cần làm:** chế độ đi chốt hiện đang đếm lùi ("Còn N phòng chờ chốt") — thêm tiến độ tiến lên kèm thanh ("Đã chốt 7/14"); mở kỳ hàng loạt hiện số phòng đã sẵn sàng.

### Zeigarnik Effect — việc dang dở thì dễ nhớ
- **Đã có:** badge số trên tab Chốt & Thu, Hoá đơn; danh sách "Việc cần làm".
- **Cần làm:**
  - Nhắc lịch chốt / thu theo `meterDay`, `collectDay` (thông báo đã có trong `notifications.ts`).
  - Form dở dang (thêm phòng, chốt chỉ số) giữ lại bản nháp khi thoát ra.

### Peak-End Rule — người dùng nhớ khoảnh khắc đỉnh và lúc kết thúc
- **Hai khoảnh khắc cần làm thật tốt:**
  1. **Chủ trọ:** màn "Đã xong kỳ này" — tổng đã thu, số phòng, cảm giác hoàn thành.
  2. **Khách thuê:** trang hoá đơn công khai `/p/[token]` sau khi chuyển khoản — trạng thái "Đã thanh toán" rõ ràng, ẩn QR.
- Tránh kết thúc bằng lỗi mơ hồ: nếu đồng bộ thất bại, nói rõ dữ liệu vẫn an toàn trên máy.

---

## 6. Quy trình làm việc

### Parkinson's Law — việc kéo dài theo thời gian được cho phép
- Mỗi màn: **tối đa 3 vòng** review → sửa (đã quy định trong checklist), sau đó ghi lại phần còn lại.
- Mỗi PR một màn / một nhóm lỗi; không gom "làm đẹp toàn app" vào một lần.

---

## Câu hỏi nhanh khi review một màn

1. Bấm được bằng ngón cái, không nhầm nút? *(Fitts)*
2. Có đúng **một** hành động chính nổi bật? *(Hick, Von Restorff)*
3. Bấm xong có phản hồi ngay? *(Doherty)*
4. Thông tin chia nhóm rõ bằng khung và khoảng cách? *(Common Region, Proximity, Miller)*
5. Trạng thái giống nhau trông giống nhau ở mọi màn? *(Similarity)*
6. Có bước nào app tự làm được thay người dùng? *(Tesler)*
7. Nhập sai định dạng có được chấp nhận và chuẩn hoá? *(Postel)*
8. Người dùng biết còn bao nhiêu việc và khi nào xong? *(Goal-Gradient, Zeigarnik, Peak-End)*
