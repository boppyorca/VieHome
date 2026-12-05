# Checklist review UI/UX — Viehome

> Chuyển thể từ bộ quy tắc checker của Taste Skill (vốn cho website) sang app Expo.
> Dùng cho bước **Review → Fix → Gate**: review không sửa code, sửa tối đa **3 vòng**/màn,
> lỗi còn lại ghi vào bảng "Chấp nhận" kèm lý do.

**Mức độ:** **P0** = chặn merge · **P1** = sửa trong vòng này · **P2** = ghi lại, sửa sau.

**Môi trường soát:**
- `npm run web` → DevTools ở **320** và **390** px (tràn, đè, cắt chữ).
- Expo Go trên **máy thật** (iPhone có home indicator + một Android) — safe area, cảm giác chạm.
- Mỗi màn: **light + dark**, và bật cỡ chữ hệ thống lớn.

---

## A. Hệ thống (token)

| # | Quy tắc | Mức | Cách kiểm |
|---|---|---|---|
| A1 | Không viết cứng mã hex trong `src/app/` (trừ `InvoiceImageCard` — luật export ảnh trắng) | P1 | `rg "'#[0-9A-Fa-f]{3,8}'" src/app` |
| A2 | Màu thương hiệu (navy/ocean) lấy từ theme, không khai báo lại trong từng file | P1 | `rg "151733\|184A78" src` |
| A3 | Cỡ chữ chỉ theo thang: 12 · 13 · 15 · 17 · 20 · 28 (+ 34/40 cho wordmark) | P2 | `rg "fontSize: \d+\.\d" src/app` → không còn số lẻ |
| A4 | Bo góc chỉ theo thang: 8 · 12 · 16 · 24 · 999 | P2 | `rg -o "borderRadius: \d+" src/app \| sort \| uniq -c` |
| A5 | Tiêu đề màn/brand dùng font serif đã chốt; thân bài font hệ thống | P2 | Nhìn |
| A6 | Một kiểu nút chính (pill 54) và một kiểu nút phụ trên toàn app | P1 | Nhìn từng màn |

## B. Màn hình đầu (phần thấy ngay, không cuộn)

| # | Quy tắc | Mức |
|---|---|---|
| B1 | Tiêu đề nói rõ màn này là gì / kỳ nào / nhà nào | P1 |
| B2 | Hành động chính nằm trong màn đầu ở 320×568 (iPhone SE) | P0 |
| B3 | Chỉ **một** hành động chính nổi bật; còn lại là nút phụ | P1 |
| B4 | Con số quan trọng nhất (tiền / số việc) đọc được trong 3 giây | P1 |

## C. Lề, căn hàng, tràn

| # | Quy tắc | Mức |
|---|---|---|
| C1 | Lề hai bên bằng nhau và giống nhau giữa các tab (đề xuất 16 hoặc 20) | P1 |
| C2 | Không có phần tử tràn ngang ở 320 px | P0 |
| C3 | Không có chữ/nút đè lên nhau (badge, số tiền dài, tên nhà dài) | P0 |
| C4 | Chuỗi dài: tên nhà ~40 ký tự, tên khách có dấu, số tiền 10 chữ số → cắt `numberOfLines` gọn, không vỡ hàng | P1 |
| C5 | Nội dung không nằm dưới notch / home indicator / tab bar | P0 |
| C6 | Tab bar không bị ép sát mép dưới trên iPhone có home indicator (kiểm `height: 62` cố định trong `(tabs)/_layout.tsx`) | P1 |

## D. Chạm & tương tác

| # | Quy tắc | Mức |
|---|---|---|
| D1 | Mọi vùng chạm ≥ **44×44** (dùng `hitSlop` cho icon nhỏ, chip lọc) | P0 |
| D2 | Mỗi nút có phản hồi khi nhấn (`pressed` style / opacity) | P1 |
| D3 | Thao tác liên quan đến tiền (xác nhận đã thu, đánh dấu đã gửi) có bước xác nhận bằng **Modal sheet**, không dùng `Alert.alert` nhiều nút (hỏng trên Web) | P0 |
| D4 | Nút đang xử lý thì khoá + hiện trạng thái, không bấm hai lần được | P1 |
| D5 | Bàn phím không che ô nhập / nút gửi | P1 |

> Hiện còn vi phạm D3: `(tabs)/collect.tsx:101`, `(tabs)/invoices.tsx:133`.

## E. Trạng thái

| # | Quy tắc | Mức |
|---|---|---|
| E1 | Có trạng thái **trống** với một câu giải thích + một hành động | P1 |
| E2 | Có trạng thái **đang tải** (skeleton đúng hình khối) | P2 |
| E3 | Có trạng thái **lỗi / offline** — dữ liệu local vẫn hiện | P1 |
| E4 | Trống do **bộ lọc** khác trống do **chưa có dữ liệu** | P2 |
| E5 | Chế độ Demo được đánh dấu rõ | P1 |
| E6 | Không có khối trống / khung hình rỗng do thiếu dữ liệu | P1 |

## F. Accessibility

| # | Quy tắc | Mức |
|---|---|---|
| F1 | Nút chỉ có icon có `accessibilityLabel` tiếng Việt | P0 |
| F2 | Phần tử bấm được có `accessibilityRole` (`button`, `tab`, `link`) | P1 |
| F3 | Tương phản chữ ≥ 4.5:1 (chữ nhỏ), ≥ 3:1 (chữ ≥ 18 / đậm) — **cả dark mode** | P0 |
| F4 | Không truyền tải trạng thái chỉ bằng màu (nợ/đã thu có chữ hoặc icon kèm) | P1 |
| F5 | Cỡ chữ hệ thống lớn không làm vỡ layout | P2 |
| F6 | Web: có focus ring khi dùng bàn phím | P2 |

## G. Chuyển động

| # | Quy tắc | Mức |
|---|---|---|
| G1 | Tôn trọng Reduce Motion (`useReducedMotion` của Reanimated) — có phương án tĩnh | P1 |
| G2 | Thời lượng 150–300 ms cho chuyển trạng thái, ≤ 520 ms cho vào màn | P2 |
| G3 | Không có animation chặn thao tác | P1 |

## H. Nội dung chữ

| # | Quy tắc | Mức |
|---|---|---|
| H1 | Không còn placeholder, "Lorem", "TODO", số mẫu trên bản thật | P0 |
| H2 | Số tiền luôn qua `formatVnd`; không tự format | P1 |
| H3 | Không tính tiền inline trong màn — chỉ đọc field `RoomCycle` / gọi `@/utils/pricing` | P0 |
| H4 | Thuật ngữ thống nhất với `GLOSSARY.md` (Kỳ, Chốt chỉ số, Hoá đơn, Nợ kỳ trước…) | P1 |
| H5 | Nút bắt đầu bằng động từ; thông báo lỗi nói cách sửa | P2 |

## I. Luật riêng của repo

| # | Quy tắc | Mức |
|---|---|---|
| I1 | Màn lọc theo `selectedHouseId` xử lý đủ `'all' \| 'unassigned' \| houseId` | P0 |
| I2 | Chia sẻ ảnh (`ViewShot` + `Sharing`) có nhánh Web fallback | P1 |
| I3 | Thêm/đổi route → `npm run typecheck` | P0 |
| I4 | Lint theo thư mục đã sửa: `npm run lint:dir -- <dir>` | P1 |

---

## Prompt review (không sửa code)

```
Chỉ review, KHÔNG sửa code.
Màn: <tên màn / file>. Ảnh chụp đính kèm: 320 + 390 px, light + dark.
Đối chiếu với docs/ui/checklist-ui.md. Với mỗi lỗi: mã quy tắc, mức P0/P1/P2,
vị trí (file:dòng), mô tả 1 câu.
Xếp theo mức độ. Kết thúc bằng 3 thay đổi đáng làm nhất.
```

## Prompt sửa

```
Sửa các lỗi P0 và P1 trong báo cáo review vòng <n> của <màn>.
Chỉ dùng token từ theme. Sau khi sửa: lint:dir thư mục đã chạm, chụp lại 320/390.
Đây là vòng <n>/3 — lỗi không sửa được ghi vào bảng Chấp nhận kèm lý do.
```

## Mẫu báo cáo cuối

```
Màn: ___           Vòng: _/3          Kết luận: ĐẠT / CÒN MỞ
P0 còn mở: ___
P1 còn mở: ___
Chấp nhận (tối đa 5):
  - <mã quy tắc> — <lý do>
Đã kiểm: 320 ☐ 390 ☐ light ☐ dark ☐ máy iOS ☐ máy Android ☐ chữ lớn ☐
Chưa kiểm được: ___
Giả định trong nội dung: ___
```
