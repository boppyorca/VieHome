import React, { useMemo, useRef, useState } from 'react';
import {
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import ViewShot from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import { FileSpreadsheet, Share2 } from 'lucide-react-native';
import { useApp } from '@/context/AppContext';
import { HouseFilterBar } from '@/components/pt/HouseFilterBar';
import { formatMonthVi, formatVnd } from '@/utils/format';
import { exportRevenueXlsx } from '@/utils/excelExport';

export default function RevenueReportScreen() {
  const { state, colors, selectedHouseId } = useApp();
  const shotRef = useRef<React.ComponentRef<typeof ViewShot>>(null);

  const availableMonths = useMemo(() => {
    const set = new Set<string>();
    for (const c of state.cycles) {
      if (c.totalAmount > 0) set.add(c.cycleMonth);
    }
    const sorted = Array.from(set).sort((a, b) => b.localeCompare(a));
    if (sorted.length === 0) {
      const now = new Date();
      sorted.push(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`);
    }
    return sorted;
  }, [state.cycles]);

  const [selectedMonths, setSelectedMonths] = useState<string[]>(() =>
    availableMonths.slice(0, 1)
  );

  const toggleMonth = (m: string) => {
    setSelectedMonths((prev) => {
      if (prev.includes(m)) {
        return prev.length > 1 ? prev.filter((x) => x !== m) : prev;
      }
      return [...prev, m];
    });
  };

  const roomMap = useMemo(() => new Map(state.rooms.map((r) => [r.id, r])), [state.rooms]);

  const filteredCycles = useMemo(() => {
    return state.cycles.filter((c) => {
      if (!selectedMonths.includes(c.cycleMonth)) return false;
      if (c.totalAmount <= 0) return false;
      const room = roomMap.get(c.roomId);
      if (!room) return false;
      if (selectedHouseId === 'unassigned' && room.houseId !== null) return false;
      if (
        selectedHouseId !== 'all' &&
        selectedHouseId !== 'unassigned' &&
        room.houseId !== selectedHouseId
      ) {
        return false;
      }
      return true;
    });
  }, [roomMap, selectedHouseId, selectedMonths, state.cycles]);

  const totals = useMemo(() => {
    let billed = 0;
    let collected = 0;
    for (const c of filteredCycles) {
      billed += c.totalAmount;
      collected += c.paidAmount;
    }
    return {
      billed,
      collected,
      remaining: Math.max(0, billed - collected),
    };
  }, [filteredCycles]);

  const handleExportExcel = async () => {
    try {
      await exportRevenueXlsx({
        selectedMonths,
        houses: state.houses,
        rooms: state.rooms,
        cycles: filteredCycles,
      });
    } catch {
      Alert.alert('Lỗi', 'Không tạo được file báo cáo Excel.');
    }
  };

  const handleShareImage = async () => {
    if (Platform.OS === 'web') {
      Alert.alert('Chia sẻ ảnh', 'Trên trình duyệt Web, hãy dùng nút Xuất Excel (.xlsx) để tải về.');
      return;
    }
    try {
      const uri = await shotRef.current?.capture?.();
      if (uri && (await Sharing.isAvailableAsync())) {
        await Sharing.shareAsync(uri, { dialogTitle: 'Chia sẻ báo cáo doanh thu' });
      }
    } catch {
      Alert.alert('Lỗi', 'Không chia sẻ được ảnh báo cáo.');
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <HouseFilterBar />

      <ScrollView contentContainerStyle={styles.container}>
        <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
          Chạm thêm tháng trước để cộng gộp vào báo cáo:
        </Text>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {availableMonths.map((m) => {
            const active = selectedMonths.includes(m);
            return (
              <TouchableOpacity
                key={m}
                onPress={() => toggleMonth(m)}
                style={[
                  styles.monthChip,
                  {
                    backgroundColor: active ? colors.primary : colors.surface,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={{
                    color: active ? '#FFF' : colors.text,
                    fontWeight: '700',
                    fontSize: 13.5,
                  }}
                >
                  Tháng {formatMonthVi(m)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Shareable Revenue Card */}
        <ViewShot ref={shotRef} options={{ format: 'png', quality: 0.95 }}>
          <View style={styles.reportCard}>
            <Text style={styles.reportTag}>
              BÁO CÁO DOANH THU · {selectedMonths.length} THÁNG ĐÃ CHỌN
            </Text>
            <Text style={styles.reportHero}>{formatVnd(totals.collected)}</Text>
            <Text style={styles.reportHeroSub}>Đã thu thực tế</Text>

            <View style={styles.reportMetricsRow}>
              <View style={styles.metricBox}>
                <Text style={styles.metricLbl}>Tổng phải thu</Text>
                <Text style={styles.metricVal}>{formatVnd(totals.billed)}</Text>
              </View>
              <View style={styles.metricBox}>
                <Text style={styles.metricLbl}>Còn thiếu</Text>
                <Text style={[styles.metricVal, { color: '#FDE047' }]}>
                  {formatVnd(totals.remaining)}
                </Text>
              </View>
            </View>
          </View>
        </ViewShot>

        {/* Export Buttons */}
        <View style={styles.exportRow}>
          <TouchableOpacity
            onPress={handleExportExcel}
            style={[styles.exportBtn, { backgroundColor: colors.success }]}
          >
            <FileSpreadsheet size={18} color="#FFF" />
            <Text style={{ color: '#FFF', fontWeight: '800', fontSize: 14 }}>
              Xuất Excel (.xlsx)
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleShareImage}
            style={[styles.exportBtn, { backgroundColor: colors.primary }]}
          >
            <Share2 size={18} color="#FFF" />
            <Text style={{ color: '#FFF', fontWeight: '800', fontSize: 14 }}>Chia sẻ ảnh</Text>
          </TouchableOpacity>
        </View>

        {/* Detailed ledger */}
        <View style={[styles.ledgerCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={{ color: colors.text, fontSize: 15.5, fontWeight: '800' }}>
            Chi tiết theo phòng ({filteredCycles.length} hoá đơn)
          </Text>

          {filteredCycles.length === 0 ? (
            <Text style={{ color: colors.textMuted, fontSize: 13.5 }}>
              Chưa có doanh thu trong khoảng tháng đã chọn.
            </Text>
          ) : (
            filteredCycles.map((c) => {
              const room = roomMap.get(c.roomId);
              const rem = Math.max(0, c.totalAmount - c.paidAmount);
              return (
                <View key={c.id} style={[styles.ledgerRow, { borderTopColor: colors.border }]}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.text, fontWeight: '700', fontSize: 14 }}>
                      {room?.roomCode ?? c.roomId} · {c.tenantName}
                    </Text>
                    <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                      Kỳ {c.cycleLabel} · Tổng {formatVnd(c.totalAmount)}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={{ color: colors.success, fontWeight: '800', fontSize: 14 }}>
                      +{formatVnd(c.paidAmount)}
                    </Text>
                    {rem > 0 && (
                      <Text style={{ color: colors.danger, fontSize: 11.5, fontWeight: '600' }}>
                        Thiếu {formatVnd(rem)}
                      </Text>
                    )}
                  </View>
                </View>
              );
            })
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 14, paddingBottom: 48 },
  monthChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  reportCard: {
    backgroundColor: '#0F6CBD',
    borderRadius: 18,
    padding: 20,
    gap: 4,
  },
  reportTag: { color: '#BFDBFE', fontSize: 11.5, fontWeight: '800', letterSpacing: 0.6 },
  reportHero: { color: '#FFFFFF', fontSize: 28, fontWeight: '800', marginTop: 4 },
  reportHeroSub: { color: '#DBEAFE', fontSize: 13 },
  reportMetricsRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.2)',
  },
  metricBox: { flex: 1, gap: 2 },
  metricLbl: { color: '#DBEAFE', fontSize: 12 },
  metricVal: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  exportRow: { flexDirection: 'row', gap: 10 },
  exportBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 12,
  },
  ledgerCard: { borderRadius: 16, borderWidth: 1, padding: 16, gap: 12 },
  ledgerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 10,
    borderTopWidth: 1,
  },
});
