import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Building2 } from 'lucide-react-native';
import { useApp } from '@/context/AppContext';

export default function ProfileAboutScreen() {
  const { colors } = useApp();

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={styles.container}>
      <View style={[styles.heroCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={[styles.logoBox, { backgroundColor: colors.primary }]}>
          <Building2 size={30} color="#FFF" />
        </View>
        <Text style={{ color: colors.text, fontSize: 20, fontWeight: '800', marginTop: 6 }}>
          Phiếu Trọ — Quản Lý Nhà Trọ
        </Text>
        <Text style={{ color: colors.textMuted, fontSize: 13.5 }}>
          Phiên bản 4.0.7 (Local-First Full Clone)
        </Text>
        <Text style={{ color: colors.textSecondary, fontSize: 13.5, textAlign: 'center', lineHeight: 20, marginTop: 6 }}>
          Ứng dụng quản lý phòng trọ toàn diện: quản lý nhiều dãy trọ, chốt số điện nước (cố định / bậc thang EVN 5–6 bậc / bậc thang nước TP.HCM & Hà Nội / khoán), tự động tạo hoá đơn kèm mã VietQR chuẩn Napas, gửi Zalo, theo dõi công nợ & xuất báo cáo Excel (.xlsx).
        </Text>
      </View>

      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={{ color: colors.text, fontWeight: '800', fontSize: 15 }}>
          Quyền riêng tư & Dữ liệu
        </Text>
        <Text style={{ color: colors.textSecondary, fontSize: 13.5, lineHeight: 20 }}>
          Toàn bộ dữ liệu nhà trọ, khách thuê, chỉ số điện nước và hoá đơn được lưu trữ trực tiếp trên thiết bị của bạn (Local-first), hoạt động mượt mà ngay cả khi không có kết nối mạng.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 14, paddingBottom: 48 },
  heroCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
    gap: 4,
  },
  logoBox: { width: 64, height: 64, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  card: { borderRadius: 16, borderWidth: 1, padding: 16, gap: 8 },
});
