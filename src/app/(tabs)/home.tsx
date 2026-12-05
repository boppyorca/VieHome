import React, { useMemo } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { FONT_DISPLAY, RADIUS, SPACE, TYPE, WEIGHT, CONTROL } from '@/constants/theme';
import { useRouter } from 'expo-router';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Building2,
  CheckCircle2,
  ChevronRight,
  FileSpreadsheet,
  Footprints,
  Gauge,
  Plus,
  Sparkles,
  Wallet,
} from 'lucide-react-native';
import { useApp } from '@/context/AppContext';
import { useAuth } from '@/context/AuthContext';
import { HouseFilterBar } from '@/components/pt/HouseFilterBar';
import { computeHomeCycleSummary } from '@/utils/cycleSummary';
import { formatVnd } from '@/utils/format';

export default function HomeScreen() {
  const {
    isReady,
    state,
    colors,
    selectedHouseId,
    setSelectedHouseId,
    outbox,
  } = useApp();
  const { user } = useAuth();
  const router = useRouter();

  const summary = useMemo(
    () => computeHomeCycleSummary({ state, selectedHouseId, outbox }),
    [state, selectedHouseId, outbox]
  );

  const isDemo = !state.account.skipDemoSeed && !user;
  const progressRatio =
    summary.totalReceivable > 0
      ? Math.min(1, summary.totalCollected / summary.totalReceivable)
      : 0;

  if (!isReady) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.bg }]}>
        <View style={styles.container}>
          <View style={[styles.skeletonBlock, { height: 72, backgroundColor: colors.surfaceSecondary }]} />
          <View style={[styles.skeletonBlock, { height: 54, borderRadius: 999, backgroundColor: colors.surfaceSecondary }]} />
          <View style={[styles.skeletonBlock, { height: 140, backgroundColor: colors.surfaceSecondary }]} />
          <View style={[styles.skeletonBlock, { height: 120, backgroundColor: colors.surfaceSecondary }]} />
        </View>
      </View>
    );
  }

  const todoItems: {
    key: string;
    label: string;
    countLabel: string;
    tone: 'warning' | 'info' | 'danger';
    onPress: () => void;
  }[] = [];

  if (summary.pendingMeterCount > 0) {
    todoItems.push({
      key: 'meter',
      label: 'Phòng chưa chốt chỉ số',
      countLabel: `${summary.pendingMeterCount} phòng`,
      tone: 'warning',
      onPress: () => router.push('/collect/walk'),
    });
  }
  if (summary.unsentInvoiceCount > 0) {
    todoItems.push({
      key: 'unsent',
      label: 'Hoá đơn đã chốt, chưa gửi',
      countLabel: `${summary.unsentInvoiceCount} phòng`,
      tone: 'info',
      onPress: () => router.push('/(tabs)/invoices'),
    });
  }
  if (summary.debtRoomCount > 0) {
    todoItems.push({
      key: 'debt',
      label: 'Phòng chưa đóng đủ tiền',
      countLabel: `${summary.debtRoomCount} phòng`,
      tone: 'danger',
      onPress: () => router.push('/(tabs)/collect'),
    });
  }
  if (summary.unmatchedCount > 0) {
    todoItems.push({
      key: 'unmatched',
      label: 'Giao dịch chuyển khoản chờ gán',
      countLabel: `${summary.unmatchedCount} giao dịch`,
      tone: 'warning',
      onPress: () => router.push('/(tabs)/collect'),
    });
  }
  if (summary.rejectedOutboxCount > 0) {
    todoItems.push({
      key: 'rejected',
      label: 'Thay đổi đồng bộ cần kiểm tra',
      countLabel: `${summary.rejectedOutboxCount} mục`,
      tone: 'danger',
      onPress: () => router.push('/profile/auth'),
    });
  }
  if (summary.expiringCount + summary.expiredCount > 0) {
    todoItems.push({
      key: 'contract',
      label: 'Hợp đồng sắp hết hoặc đã hết',
      countLabel: `${summary.expiringCount + summary.expiredCount} phòng`,
      tone: 'warning',
      onPress: () =>
        router.push({
          pathname: '/(tabs)/rooms',
          params: { filter: summary.expiredCount > 0 ? 'expired' : 'expiring' },
        }),
    });
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.bg }]}>
      <HouseFilterBar />

      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        {/* 1. Header */}
        <View style={styles.headerBlock}>
          <View style={styles.headerTopRow}>
            <View style={{ flex: 1, minWidth: 160 }}>
              <Text style={[styles.greetingTitle, { color: colors.text }]} numberOfLines={2}>
                Tổng quan nhà trọ
              </Text>
              <Text style={[styles.cycleSubtitle, { color: colors.textSecondary }]} numberOfLines={1}>
                {summary.activeCycleLabel
                  ? `Kỳ ${summary.activeCycleLabel}`
                  : 'Chưa có kỳ thu đang mở'}
              </Text>
            </View>

            {isDemo ? (
              <Pressable
                onPress={() => router.push('/login')}
                accessibilityRole="button"
                accessibilityLabel="Đang dùng dữ liệu demo, bấm để đăng nhập"
                hitSlop={8}
                style={({ pressed }) => [
                  styles.demoBadge,
                  {
                    backgroundColor: colors.warningSoft,
                    borderColor: colors.warning,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
              >
                <Sparkles size={14} color={colors.warning} />
                <Text style={[styles.demoBadgeText, { color: colors.warning }]}>
                  Dữ liệu demo · Đăng nhập
                </Text>
              </Pressable>
            ) : null}
          </View>
        </View>

        {/* Empty states */}
        {!summary.hasAnyData ? (
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Building2 size={28} color={colors.brandAccent} />
            <Text style={[styles.cardTitle, { color: colors.text }]}>
              Bạn chưa có dãy trọ hoặc phòng nào
            </Text>
            <Text style={[styles.bodyText, { color: colors.textSecondary }]}>
              Thêm dãy trọ đầu tiên để bắt đầu chốt điện nước, gửi hoá đơn VietQR và theo dõi thu tiền.
            </Text>
            <Pressable
              onPress={() => router.push('/houses/new')}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.primaryPill,
                { backgroundColor: colors.brand, opacity: pressed ? 0.88 : 1 },
              ]}
            >
              <Text style={[styles.primaryPillText, { color: colors.onBrand }]}>
                Thêm dãy trọ đầu tiên
              </Text>
            </Pressable>
          </View>
        ) : summary.filteredRoomsCount === 0 ? (
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>
              Dãy trọ đang chọn chưa có phòng
            </Text>
            <Text style={[styles.bodyText, { color: colors.textSecondary }]}>
              Bộ lọc nhà trọ hiện tại không có phòng nào đang hoạt động.
            </Text>
            <Pressable
              onPress={() => setSelectedHouseId('all')}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.secondaryPill,
                { borderColor: colors.border, backgroundColor: colors.surface, opacity: pressed ? 0.8 : 1 },
              ]}
            >
              <Text style={[styles.secondaryPillText, { color: colors.brandAccent }]}>
                Bỏ lọc nhà trọ
              </Text>
            </Pressable>
          </View>
        ) : (
          <>
            {/* Primary Dynamic Action (1 prominent pill CTA or All-Done status) */}
            {summary.primaryAction === 'collect_meter' ? (
              <Pressable
                onPress={() => router.push('/collect/walk')}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.primaryPill,
                  { backgroundColor: colors.brand, opacity: pressed ? 0.88 : 1 },
                ]}
              >
                <Gauge size={18} color={colors.onBrand} />
                <Text style={[styles.primaryPillText, { color: colors.onBrand }]}>
                  Đi chốt ({summary.pendingMeterCount} phòng)
                </Text>
                <ArrowRight size={18} color={colors.onBrand} />
              </Pressable>
            ) : summary.primaryAction === 'send_invoices' ? (
              <Pressable
                onPress={() => router.push('/(tabs)/invoices')}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.primaryPill,
                  { backgroundColor: colors.brand, opacity: pressed ? 0.88 : 1 },
                ]}
              >
                <FileSpreadsheet size={18} color={colors.onBrand} />
                <Text style={[styles.primaryPillText, { color: colors.onBrand }]}>
                  Gửi hoá đơn ({summary.unsentInvoiceCount})
                </Text>
                <ArrowRight size={18} color={colors.onBrand} />
              </Pressable>
            ) : summary.primaryAction === 'view_debt' ? (
              <Pressable
                onPress={() => router.push('/(tabs)/collect')}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.primaryPill,
                  { backgroundColor: colors.brand, opacity: pressed ? 0.88 : 1 },
                ]}
              >
                <Wallet size={18} color={colors.onBrand} />
                <Text style={[styles.primaryPillText, { color: colors.onBrand }]}>
                  Xem {summary.debtRoomCount} phòng còn nợ
                </Text>
                <ArrowRight size={18} color={colors.onBrand} />
              </Pressable>
            ) : (
              <View
                style={[
                  styles.doneBanner,
                  { backgroundColor: colors.successSoft, borderColor: colors.success },
                ]}
              >
                <CheckCircle2 size={20} color={colors.success} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.doneTitle, { color: colors.success }]}>
                    Đã xong kỳ này
                  </Text>
                  <Text style={[styles.doneSub, { color: colors.textSecondary }]}>
                    Tổng đã thu: {formatVnd(summary.totalCollected)}
                  </Text>
                </View>
              </View>
            )}

            {/* 2. Việc cần làm (only visible if N > 0) */}
            {todoItems.length > 0 ? (
              <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>Việc cần làm</Text>
                <View style={{ gap: 8 }}>
                  {todoItems.map((item) => {
                    const badgeBg =
                      item.tone === 'danger'
                        ? colors.dangerSoft
                        : item.tone === 'info'
                          ? colors.infoSoft
                          : colors.warningSoft;
                    const badgeColor =
                      item.tone === 'danger'
                        ? colors.danger
                        : item.tone === 'info'
                          ? colors.info
                          : colors.warning;
                    return (
                      <Pressable
                        key={item.key}
                        onPress={item.onPress}
                        accessibilityRole="button"
                        style={({ pressed }) => [
                          styles.todoRow,
                          {
                            backgroundColor: colors.bg,
                            borderColor: colors.border,
                            opacity: pressed ? 0.82 : 1,
                          },
                        ]}
                      >
                        <AlertTriangle size={16} color={badgeColor} />
                        <Text
                          style={[styles.todoLabel, { color: colors.text }]}
                          numberOfLines={2}
                        >
                          {item.label}
                        </Text>
                        <View style={[styles.countChip, { backgroundColor: badgeBg }]}>
                          <Text style={[styles.countChipText, { color: badgeColor }]}>
                            {item.countLabel}
                          </Text>
                        </View>
                        <ChevronRight size={16} color={colors.textMuted} />
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ) : null}

            {/* 3. Thu tiền kỳ này */}
            <Pressable
              onPress={() => router.push('/collect/revenue')}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.card,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  opacity: pressed ? 0.86 : 1,
                },
              ]}
            >
              <View style={styles.rowBetween}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>Thu tiền kỳ này</Text>
                <ChevronRight size={18} color={colors.textMuted} />
              </View>

              <Text style={[styles.bigMoney, { color: colors.brandAccent }]} numberOfLines={1}>
                {formatVnd(summary.totalCollected)}
              </Text>
              <Text style={[styles.bodyText, { color: colors.textSecondary }]} numberOfLines={1}>
                trên tổng phải thu {formatVnd(summary.totalReceivable)}
              </Text>

              <View style={[styles.progressTrack, { backgroundColor: colors.surfaceSecondary }]}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      backgroundColor: colors.success,
                      width: `${Math.round(progressRatio * 100)}%`,
                    },
                  ]}
                />
              </View>

              <Text style={[styles.metaText, { color: colors.textMuted }]}>
                {summary.paidRoomsCount}/{summary.occupiedCount} phòng đang thuê đã đóng đủ
              </Text>
            </Pressable>

            {/* 4. Tình trạng phòng */}
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Tình trạng phòng</Text>
              <View style={styles.gridRow}>
                <StatusTile
                  label="Đang thuê"
                  count={summary.occupiedCount}
                  color={colors.brandAccent}
                  bg={colors.brandSoft}
                  textColor={colors.text}
                  onPress={() =>
                    router.push({ pathname: '/(tabs)/rooms', params: { filter: 'occupied' } })
                  }
                />
                <StatusTile
                  label="Phòng trống"
                  count={summary.vacantCount}
                  color={colors.success}
                  bg={colors.successSoft}
                  textColor={colors.text}
                  onPress={() =>
                    router.push({ pathname: '/(tabs)/rooms', params: { filter: 'vacant' } })
                  }
                />
              </View>
              <View style={styles.gridRow}>
                <StatusTile
                  label="Sắp hết HĐ"
                  count={summary.expiringCount}
                  color={colors.warning}
                  bg={colors.warningSoft}
                  textColor={colors.text}
                  onPress={() =>
                    router.push({ pathname: '/(tabs)/rooms', params: { filter: 'expiring' } })
                  }
                />
                <StatusTile
                  label="Hết HĐ"
                  count={summary.expiredCount}
                  color={colors.danger}
                  bg={colors.dangerSoft}
                  textColor={colors.text}
                  onPress={() =>
                    router.push({ pathname: '/(tabs)/rooms', params: { filter: 'expired' } })
                  }
                />
              </View>
            </View>

            {/* 5. Lối tắt (max 3 secondary actions) */}
            <View style={styles.shortcutsRow}>
              <ShortcutBtn
                icon={<Footprints size={16} color={colors.brandAccent} />}
                label="Chốt lần lượt"
                colors={colors}
                onPress={() => router.push('/collect/walk')}
              />
              <ShortcutBtn
                icon={<Plus size={16} color={colors.brandAccent} />}
                label="Thêm phòng"
                colors={colors}
                onPress={() => router.push('/room/new')}
              />
              <ShortcutBtn
                icon={<BarChart3 size={16} color={colors.brandAccent} />}
                label="Doanh thu"
                colors={colors}
                onPress={() => router.push('/collect/revenue')}
              />
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

function StatusTile({
  label,
  count,
  color,
  bg,
  textColor,
  onPress,
}: {
  label: string;
  count: number;
  color: string;
  bg: string;
  textColor: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${count} phòng`}
      style={({ pressed }) => [
        styles.tile,
        { backgroundColor: bg, opacity: pressed ? 0.82 : 1 },
      ]}
    >
      <Text style={[styles.tileCount, { color }]}>{count}</Text>
      <Text style={[styles.tileLabel, { color: textColor }]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

function ShortcutBtn({
  icon,
  label,
  colors,
  onPress,
}: {
  icon: React.ReactNode;
  label: string;
  colors: ReturnType<typeof useApp>['colors'];
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.shortcutBtn,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          opacity: pressed ? 0.82 : 1,
        },
      ]}
    >
      {icon}
      <Text style={[styles.shortcutText, { color: colors.text }]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  container: { padding: 16, gap: 14, paddingBottom: 32 },
  skeletonBlock: { borderRadius: 16, width: '100%' },
  headerBlock: { gap: 6 },
  headerTopRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  greetingTitle: {
    fontSize: TYPE.largeTitle,
    fontWeight: WEIGHT.heavy,
    fontFamily: FONT_DISPLAY,
  },
  cycleSubtitle: { fontSize: TYPE.body, fontWeight: WEIGHT.semibold, marginTop: 2 },
  demoBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: RADIUS.pill,
    paddingHorizontal: SPACE.sm,
    paddingVertical: SPACE.xs,
    minHeight: CONTROL.minTouch,
  },
  demoBadgeText: { fontSize: TYPE.caption, fontWeight: WEIGHT.bold },
  primaryPill: {
    height: CONTROL.button,
    borderRadius: RADIUS.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: SPACE.lg,
  },
  primaryPillText: { fontSize: TYPE.headline, fontWeight: WEIGHT.bold },
  secondaryPill: {
    height: 48,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  secondaryPillText: { fontSize: 15, fontWeight: '700' },
  doneBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
  },
  doneTitle: { fontSize: 17, fontWeight: '800' },
  doneSub: { fontSize: 13, fontWeight: '600', marginTop: 2 },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 10,
  },
  cardTitle: { fontSize: 17, fontWeight: '700' },
  sectionTitle: { fontSize: 17, fontWeight: '700' },
  bodyText: { fontSize: 15, lineHeight: 22 },
  metaText: { fontSize: 13 },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bigMoney: { fontSize: 28, fontWeight: '800' },
  progressTrack: {
    height: 8,
    borderRadius: 999,
    overflow: 'hidden',
    marginTop: 4,
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },
  todoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 48,
  },
  todoLabel: { flex: 1, flexShrink: 1, fontSize: 15, fontWeight: '600' },
  countChip: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  countChipText: { fontSize: 12, fontWeight: '700' },
  gridRow: { flexDirection: 'row', gap: 10 },
  tile: {
    flex: 1,
    borderRadius: 12,
    padding: 12,
    minHeight: 68,
    justifyContent: 'center',
    gap: 4,
  },
  tileCount: { fontSize: 20, fontWeight: '800' },
  tileLabel: { fontSize: 13, fontWeight: '600' },
  shortcutsRow: { flexDirection: 'row', gap: 8 },
  shortcutBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 12,
    borderWidth: 1,
    minHeight: 46,
    paddingHorizontal: 8,
  },
  shortcutText: { fontSize: 13, fontWeight: '700' },
});
