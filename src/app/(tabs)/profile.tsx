import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  ArrowLeftRight,
  BarChart3,
  Bell,
  BookOpen,
  Building2,
  ChevronRight,
  CreditCard,
  Database,
  HelpCircle,
  Info,
  LifeBuoy,
  MessageSquarePlus,
  Moon,
  Sparkles,
  Zap,
} from 'lucide-react-native';
import { useApp } from '@/context/AppContext';
import { useAuth } from '@/context/AuthContext';
import { findBankByBin } from '@/constants/banks';
import { formatPricingSummaryVi } from '@/utils/pricing';
import { formatDateVi } from '@/utils/format';
import { ThemePreference } from '@/types/models';

export default function ProfileScreen() {
  const { state, colors, updateAccount } = useApp();
  const { user } = useAuth();
  const router = useRouter();
  const { account } = state;

  const bankMeta = findBankByBin(account.bank.bankBin);
  const bankSummary = account.bank.bankAccountNumber
    ? `${bankMeta?.shortName ?? account.bank.bankBin} · ${account.bank.bankAccountNumber}`
    : 'Chưa cài STK nhận tiền (bấm để tạo VietQR)';

  const activeHousesCount = state.houses.filter((h) => !h.archived).length;
  const themeLabel =
    account.theme === 'system' ? 'Hệ thống' : account.theme === 'dark' ? 'Tối' : 'Sáng';

  const cycleTheme = () => {
    const order: ThemePreference[] = ['light', 'dark', 'system'];
    const next = order[(order.indexOf(account.theme) + 1) % order.length];
    updateAccount({ theme: next });
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={styles.container}>
      {/* Pro / Status Card */}
      <TouchableOpacity
        style={[styles.proBanner, { backgroundColor: colors.brand }]}
        onPress={() => router.push('/profile/auth')}
        activeOpacity={0.85}
        accessibilityRole="button"
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Sparkles size={22} color="#FDE047" />
          <View style={{ flex: 1 }}>
            <Text style={[styles.proTitle, { color: colors.onBrand }]}>
              {user ? `Cloud: ${user.email ?? 'Đã đăng nhập'}` : 'Đăng nhập Cloud & Đồng bộ'}
            </Text>
            <Text style={[styles.proSub, { color: colors.onBrand, opacity: 0.85 }]}>
              {user
                ? 'Đang bật đồng bộ tự động · Bấm để đổi mật khẩu / đăng xuất'
                : `Chế độ Offline/Demo · Dùng miễn phí đến ${formatDateVi(account.trialEndsAt.slice(0, 10))}`}
            </Text>
          </View>
          <ChevronRight size={18} color={colors.onBrand} />
        </View>
      </TouchableOpacity>

      {/* Group 1: Quản lý & Tài chính */}
      <Text style={[styles.groupHeader, { color: colors.textSecondary }]}>NHÀ TRỌ & THANH TOÁN</Text>
      <View style={[styles.groupCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <MenuRow
          icon={Building2}
          title={`Quản lý nhà trọ (${activeHousesCount})`}
          subtitle="Thêm dãy trọ, đổi tên, STK riêng hoặc lưu trữ"
          onPress={() => router.push('/houses')}
        />
        <Divider />
        <MenuRow
          icon={CreditCard}
          title="Số tài khoản nhận tiền"
          subtitle={bankSummary}
          onPress={() => router.push('/profile/bank')}
        />
        <Divider />
        <MenuRow
          icon={Zap}
          title="Giá điện nước mặc định"
          subtitle={formatPricingSummaryVi(account)}
          onPress={() => router.push('/profile/pricing')}
        />
        <Divider />
        <MenuRow
          icon={BarChart3}
          title="Báo cáo doanh thu & Xuất Excel"
          subtitle="Tổng hợp theo tháng, tải ảnh hoặc file .xlsx"
          onPress={() => router.push('/collect/revenue')}
        />
        <Divider />
        <MenuRow
          icon={ArrowLeftRight}
          title="Chuyển phòng sang nhà khác"
          subtitle="Gán lại dãy trọ cho các phòng đang quản lý"
          onPress={() => router.push('/profile/transfer')}
        />
      </View>

      {/* Group 2: Tiện ích & Dữ liệu */}
      <Text style={[styles.groupHeader, { color: colors.textSecondary }]}>CÀI ĐẶT & DỮ LIỆU</Text>
      <View style={[styles.groupCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <MenuRow
          icon={Bell}
          title="Thông báo nhắc lịch"
          subtitle={
            account.notifications.enabled
              ? `Bật · ${String(account.notifications.hour).padStart(2, '0')}:${String(
                  account.notifications.minute
                ).padStart(2, '0')}`
              : 'Đang tắt'
          }
          onPress={() => router.push('/profile/notifications')}
        />
        <Divider />
        <MenuRow
          icon={Moon}
          title="Giao diện"
          subtitle={`Hiện tại: ${themeLabel} (chạm để đổi Sáng / Tối / Hệ thống)`}
          onPress={cycleTheme}
        />
        <Divider />
        <MenuRow
          icon={Database}
          title="Dữ liệu & Sao lưu"
          subtitle="20 phòng demo, xuất/nhập JSON sao lưu, xoá dữ liệu"
          onPress={() => router.push('/profile/data')}
        />
      </View>

      {/* Group 3: Hướng dẫn & Hỗ trợ */}
      <Text style={[styles.groupHeader, { color: colors.textSecondary }]}>HỖ TRỢ & THÔNG TIN</Text>
      <View style={[styles.groupCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <MenuRow
          icon={BookOpen}
          title="Hướng dẫn nhanh"
          subtitle="Xem lại các bước dùng app"
          onPress={() => router.push('/quick-guide')}
        />
        <Divider />
        <MenuRow
          icon={HelpCircle}
          title="Câu hỏi thường gặp (FAQ)"
          subtitle="Giải đáp nhanh khi dùng"
          onPress={() => router.push('/profile/faq')}
        />
        <Divider />
        <MenuRow
          icon={LifeBuoy}
          title="Liên hệ hỗ trợ"
          subtitle="Zalo, Messenger, YouTube, Email"
          onPress={() => router.push('/profile/support')}
        />
        <Divider />
        <MenuRow
          icon={MessageSquarePlus}
          title="Gửi góp ý & Báo lỗi"
          subtitle="Ý kiến của bạn giúp Viehome tốt hơn"
          onPress={() => router.push('/profile/feedback')}
        />
        <Divider />
        <MenuRow
          icon={Info}
          title="Giới thiệu ứng dụng"
          subtitle="Phiên bản 4.0.7 (Local-First + Cloud Sync)"
          onPress={() => router.push('/profile/about')}
        />
      </View>
    </ScrollView>
  );
}

function MenuRow({
  icon: Icon,
  title,
  subtitle,
  onPress,
}: {
  icon: React.ComponentType<{ size?: number; color?: string }>;
  title: string;
  subtitle: string;
  onPress: () => void;
}) {
  const { colors } = useApp();
  return (
    <TouchableOpacity onPress={onPress} style={styles.menuRow}>
      <View style={[styles.iconBox, { backgroundColor: colors.primarySoft }]}>
        <Icon size={18} color={colors.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.menuTitle, { color: colors.text }]}>{title}</Text>
        <Text style={[styles.menuSub, { color: colors.textMuted }]} numberOfLines={1}>
          {subtitle}
        </Text>
      </View>
      <ChevronRight size={18} color={colors.textMuted} />
    </TouchableOpacity>
  );
}

function Divider() {
  const { colors } = useApp();
  return <View style={{ height: 1, backgroundColor: colors.border, marginLeft: 56 }} />;
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 10, paddingBottom: 48 },
  proBanner: {
    padding: 16,
    borderRadius: 16,
    marginBottom: 4,
  },
  proTitle: { color: '#FFFFFF', fontSize: 15.5, fontWeight: '800' },
  proSub: { color: '#DBEAFE', fontSize: 12.5, marginTop: 2 },
  groupHeader: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginTop: 6,
    marginLeft: 4,
  },
  groupCard: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  iconBox: {
    width: 34,
    height: 34,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuTitle: { fontSize: 15, fontWeight: '700' },
  menuSub: { fontSize: 12.5, marginTop: 2 },
});
