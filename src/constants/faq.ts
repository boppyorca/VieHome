export interface FaqItem {
  id: string;
  category: 'setup' | 'meters' | 'invoices' | 'rooms' | 'account';
  question: string;
  answer: string;
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'what-is-app',
    category: 'setup',
    question: 'App này dùng để làm gì?',
    answer:
      'Quản lý phòng trọ: chốt số điện nước (nhập tay hoặc đọc số từ ảnh đồng hồ), xuất hoá đơn có mã VietQR, gửi qua Zalo và theo dõi thu tiền / báo cáo doanh thu theo tháng.',
  },
  {
    id: 'setup-first',
    category: 'setup',
    question: 'Cần cài gì trước khi dùng?',
    answer:
      'Cài STK nhận tiền (Tài khoản › Số tài khoản nhận tiền), rồi giá điện nước mặc định (Tài khoản › Giá điện nước), rồi thêm nhà trọ và phòng.',
  },
  {
    id: 'how-to-add-room',
    category: 'rooms',
    question: 'Thêm phòng thế nào?',
    answer:
      'Phòng › nút + ở góc dưới bên phải › Thêm phòng. Chọn nhà trọ, thêm tên phòng, tầng, người thuê, SĐT Zalo, tiền phòng, phụ phí và chỉ số điện nước đầu kỳ.',
  },
  {
    id: 'how-to-record-meters',
    category: 'meters',
    question: 'Chốt số điện nước thế nào?',
    answer:
      'Chốt số › chọn phòng cần chốt (hoặc bấm Đi chốt lần lượt) › nhập số điện, nước mới hoặc chụp ảnh đồng hồ để ứng dụng đọc số › Lưu.',
  },
  {
    id: 'meter-smaller-than-prev',
    category: 'meters',
    question: 'Số mới nhỏ hơn số cũ?',
    answer:
      'App báo lỗi vì chỉ số mới phải từ số cũ trở lên. Hãy kiểm tra lại chỉ số hoặc sửa chỉ số đầu kỳ ở Sửa phòng › Lịch & chỉ số (ví dụ khi thay đồng hồ mới).',
  },
  {
    id: 'electric-methods',
    category: 'meters',
    question: 'Có những cách tính điện nào?',
    answer:
      'Cố định giá từng kWh (mặc định), bậc thang 5 bậc EVN mới (từ 11/2026), bậc thang 6 bậc cũ, hoặc toàn bộ theo bậc 3. Có thể tuỳ chỉnh đơn giá từng bậc.',
  },
  {
    id: 'water-methods',
    category: 'meters',
    question: 'Có những cách tính nước nào?',
    answer:
      'Đồng hồ × giá từng m³, bậc thang TP.HCM (theo người: ≤4, 4–6, >6 m³/người), bậc thang Hà Nội (theo m³: ≤10, 10–20, 20–30, >30 m³), hoặc khoán theo tháng. Hỗ trợ cộng % thoát nước và VAT.',
  },
  {
    id: 'residents-impact',
    category: 'meters',
    question: 'Vì sao số người ở ảnh hưởng tiền điện/nước?',
    answer:
      'Giá bậc thang theo đầu người nhân hạn mức định mức của từng bậc với số người đang ở trong phòng.',
  },
  {
    id: 'invoice-items',
    category: 'invoices',
    question: 'Hoá đơn gồm những khoản nào?',
    answer:
      'Tiền phòng, điện, nước (kèm thoát nước/VAT nếu bật), phụ phí (rác, wifi, xe...), giảm giá và nợ kỳ trước (nếu có).',
  },
  {
    id: 'how-to-send-invoice',
    category: 'invoices',
    question: 'Gửi hoá đơn cho khách thế nào?',
    answer:
      'Hoá đơn › chọn phòng › Tải/Chia sẻ hình hoá đơn có mã VietQR hoặc Sao chép nội dung gửi qua Zalo › Đánh dấu đã gửi.',
  },
  {
    id: 'why-no-qr',
    category: 'invoices',
    question: 'Vì sao hoá đơn không có mã QR?',
    answer:
      'Do chưa cài STK nhận tiền. Hãy vào Tài khoản › Số tài khoản nhận tiền (hoặc cài STK riêng cho từng nhà trọ) chọn ngân hàng, nhập số tài khoản và tên chủ TK để có VietQR.',
  },
  {
    id: 'verify-transfer',
    category: 'invoices',
    question: 'Khách chuyển khoản, làm sao biết?',
    answer:
      'Đối chiếu trong app ngân hàng của bạn theo Nội dung CK trên hoá đơn, rồi bấm Đã thu đủ (hoặc Đóng 1 phần) trong tab Thu tiền.',
  },
  {
    id: 'partial-payment',
    category: 'invoices',
    question: 'Khách đóng thiếu?',
    answer:
      'Bấm Đóng 1 phần và nhập số tiền đã thu. Phần còn lại hiện ở Còn phải thu.',
  },
  {
    id: 'carry-debt',
    category: 'invoices',
    question: 'Mở tháng mới thì tiền nợ đi đâu?',
    answer:
      'Khi bấm Mở kỳ tiếp, kỳ hiện tại sẽ đóng, chỉ số cuối thành mốc đầu kỳ mới và tiền còn thiếu tự động chuyển sang mục Nợ kỳ trước của hoá đơn tháng mới.',
  },
  {
    id: 'vacate-room',
    category: 'rooms',
    question: 'Người thuê trả phòng thì làm gì?',
    answer:
      'Vào trang Phòng hoặc Thu tiền › chọn phòng › Trả phòng. Chọn trạng thái hoàn cọc và xử lý khoản còn nợ nếu có, phòng sẽ chuyển về trạng thái Trống.',
  },
  {
    id: 'relet-room',
    category: 'rooms',
    question: 'Phòng trống, có khách mới thì sao?',
    answer:
      'Mở phòng trống › bấm Cho thuê phòng (Cho thuê lại). Nhập thông tin khách mới, tiền thuê, tiền cọc và kiểm tra lại chỉ số bàn giao điện nước.',
  },
  {
    id: 'edit-room-info',
    category: 'rooms',
    question: 'Sửa tiền phòng, cọc, chu kỳ thuê, SĐT Zalo ở đâu?',
    answer:
      'Mở phòng › bấm Sửa. Có đầy đủ các mục: Tên phòng & tầng, Khách & Zalo, Tiền thuê & phụ phí, Lịch & đơn giá.',
  },
  {
    id: 'multi-houses',
    category: 'rooms',
    question: 'Quản lý nhiều nhà trọ thế nào?',
    answer:
      'Tài khoản › Nhà trọ để thêm hoặc quản lý các dãy trọ (mỗi nhà có thể dùng STK ngân hàng riêng). Trên tab Phòng, chạm thanh chọn nhà ở đầu trang để lọc phòng theo từng nhà.',
  },
  {
    id: 'offline-mode',
    category: 'account',
    question: 'Mất mạng có sao không?',
    answer:
      'Không sao. Mọi dữ liệu phòng, chỉ số và hoá đơn được lưu trực tiếp trên thiết bị (Local-first), bạn vẫn chốt số và quản lý bình thường khi offline. Bạn cũng có thể xuất/nhập bản sao lưu ở Tài khoản › Dữ liệu.',
  },
  {
    id: 'theme-mode',
    category: 'account',
    question: 'Đổi giao diện sáng/tối?',
    answer: 'Tài khoản › Giao diện — chạm để đổi giữa Hệ thống, Sáng và Tối.',
  },
];

export const SUPPORT_CHANNELS = {
  zaloGroup: 'https://zalo.me/g/08iq9ubmulisnyoiqpbkmx',
  messenger: 'https://m.me/phieutro.quanlynhatro',
  youtube: 'https://www.youtube.com/@PhiếuTrọ',
  email: 'hotro@phieutro.app',
};
