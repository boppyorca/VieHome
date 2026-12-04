import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { CheckCircle2, FileText, Gauge, Send, Wallet } from 'lucide-react-native';
import { useApp } from '@/context/AppContext';

const STEPS = [
  {
    icon: Wallet,
    title: 'Bước 1: Cài đặt ban đầu',
    desc: 'Vào Tài khoản › Số tài khoản nhận tiền để cài ngân hàng tạo mã VietQR. Chỉnh giá điện nước mặc định tại Tài khoản › Giá điện nước, sau đó thêm nhà và phòng.',
  },
  {
    icon: Gauge,
    title: 'Bước 2: Chốt số điện nước',
    desc: 'Đến kỳ, mở tab Chốt & Thu › chọn phòng cần chốt (hoặc bấm Đi chốt lần lượt) › nhập chỉ số mới hoặc chụp ảnh đồng hồ để đọc số › bấm Lưu.',
  },
  {
    icon: Send,
    title: 'Bước 3: Xuất hoá đơn VietQR & gửi Zalo',
    desc: 'Mở tab Hoá đơn › chọn phòng › Chia sẻ ảnh hoá đơn có sẵn mã VietQR hoặc sao chép nội dung gửi qua Zalo › bấm Đánh dấu đã gửi.',
  },
  {
    icon: CheckCircle2,
    title: 'Bước 4: Thu tiền & Mở kỳ tiếp',
    desc: 'Đối chiếu chuyển khoản trong app ngân hàng › vào tab Chốt & Thu › bấm Đã thu đủ (hoặc Đóng 1 phần). Xong bấm Mở kỳ tiếp để chuyển chỉ số cuối sang tháng mới (nợ còn lại tự chuyển sang Nợ kỳ trước).',
  },
  {
    icon: FileText,
    title: 'Bước 5: Báo cáo doanh thu & Xuất Excel',
    desc: 'Xem tổng hợp Phải thu, Đã thu, Còn thiếu theo từng tháng và xuất file Excel (.xlsx) hoặc ảnh báo cáo tại màn Báo cáo doanh thu.',
  },
];

export default function QuickGuideScreen() {
  const { colors } = useApp();
  const router = useRouter();

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={styles.container}>
      <Text style={[styles.lead, { color: colors.textSecondary }]}>
        Quy trình quản lý phòng trọ khép kín hàng tháng với Phiếu Trọ:
      </Text>

      {STEPS.map((s, idx) => {
        const Icon = s.icon;
        return (
          <View
            key={idx}
            style={[styles.stepCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <View style={[styles.iconWrap, { backgroundColor: colors.primarySoft }]}>
              <Icon size={22} color={colors.primary} />
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[styles.stepTitle, { color: colors.text }]}>{s.title}</Text>
              <Text style={[styles.stepDesc, { color: colors.textSecondary }]}>{s.desc}</Text>
            </View>
          </View>
        );
      })}

      <TouchableOpacity
        onPress={() => router.back()}
        style={[styles.doneBtn, { backgroundColor: colors.primary }]}
      >
        <Text style={{ color: colors.primaryText, fontWeight: '800', fontSize: 15 }}>
          Đã hiểu · Quay lại ứng dụng
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 12, paddingBottom: 40 },
  lead: { fontSize: 14, lineHeight: 20, marginBottom: 4 },
  stepCard: {
    flexDirection: 'row',
    gap: 14,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepTitle: { fontSize: 15, fontWeight: '800' },
  stepDesc: { fontSize: 13.5, lineHeight: 20 },
  doneBtn: {
    marginTop: 8,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
});
