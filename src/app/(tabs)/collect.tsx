import React, { useMemo, useState } from 'react';
import {
  Alert,
  Linking,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useRouter } from 'expo-router';
import {
  BarChart3,
  CheckCircle2,
  Footprints,
  Gauge,
  LogOut,
  MessageCircle,
  RotateCw,
  Wallet,
} from 'lucide-react-native';
import { useApp } from '@/context/AppContext';
import { HouseFilterBar } from '@/components/pt/HouseFilterBar';
import {
  ConfirmSheetModal,
  CycleOpenModal,
  PartialPaymentModal,
  VacateRoomModal,
} from '@/components/pt/ActionSheets';
import { BatchRolloverModal } from '@/components/pt/BatchRolloverModal';
import { isCycleMeterComplete } from '@/utils/pricing';
import { formatVnd } from '@/utils/format';
import { buildDebtReminderZaloMessage, resolvePayoutBank } from '@/utils/vietqr';
import { buildPublicInvoiceShareUrl } from '@/services/publicInvoice';
import { Room, RoomCycle, UnmatchedTransfer } from '@/types/models';

export default function CollectScreen() {
  const {
    state,
    colors,
    selectedHouseId,
    recordFullPayment,
    assignUnmatchedTransfer,
    dismissUnmatchedTransfer,
  } = useApp();
  const router = useRouter();

  const [tabMode, setTabMode] = useState<'meter' | 'collect'>('meter');
  const [meterFilter, setMeterFilter] = useState<'pending' | 'done'>('pending');
  const [collectFilter, setCollectFilter] = useState<'unpaid' | 'paid'>('unpaid');

  const [partialTarget, setPartialTarget] = useState<{ room: Room; cycle: RoomCycle } | null>(null);
  const [nextCycleTarget, setNextCycleTarget] = useState<{ room: Room; cycle: RoomCycle } | null>(
    null
  );
  const [vacateTarget, setVacateTarget] = useState<{ room: Room; cycle: RoomCycle } | null>(null);
  const [fullPayTarget, setFullPayTarget] = useState<{ room: Room; cycle: RoomCycle } | null>(null);
  const [batchModalOpen, setBatchModalOpen] = useState(false);
  const [assignTarget, setAssignTarget] = useState<UnmatchedTransfer | null>(null);

  const openUnmatched = useMemo(
    () =>
      (state.unmatchedTransfers ?? []).filter(
        (t) => !t.dismissed && t.assignedCycleId === null
      ),
    [state.unmatchedTransfers]
  );

  const items = useMemo(() => {
    const cycleByRoom = new Map<string, RoomCycle>();
    for (const c of state.cycles) {
      if (c.status === 'open') cycleByRoom.set(c.roomId, c);
    }

    return state.rooms
      .filter((r) => {
        if (r.status !== 'occupied') return false;
        if (selectedHouseId === 'unassigned' && r.houseId !== null) return false;
        if (
          selectedHouseId !== 'all' &&
          selectedHouseId !== 'unassigned' &&
          r.houseId !== selectedHouseId
        ) {
          return false;
        }
        return cycleByRoom.has(r.id);
      })
      .map((r) => {
        const cycle = cycleByRoom.get(r.id)!;
        const meterComplete = isCycleMeterComplete(cycle, r, state.account);
        const remaining = Math.max(0, cycle.totalAmount - cycle.paidAmount);
        return { room: r, cycle, meterComplete, remaining };
      })
      .sort((a, b) => a.room.roomCode.localeCompare(b.room.roomCode));
  }, [selectedHouseId, state.account, state.cycles, state.rooms]);

  const pendingMeterItems = items.filter((i) => !i.meterComplete);
  const doneMeterItems = items.filter((i) => i.meterComplete);
  const unpaidCollectItems = items.filter((i) => i.meterComplete && i.remaining > 0);
  const paidCollectItems = items.filter(
    (i) => i.meterComplete && i.cycle.totalAmount > 0 && i.remaining === 0
  );

  const confirmFullPayment = (room: Room, cycle: RoomCycle) => {
    setFullPayTarget({ room, cycle });
  };

  const handleDebtReminder = async (room: Room, cycle: RoomCycle) => {
    const house = room.houseId ? state.houses.find((h) => h.id === room.houseId) : undefined;
    const bank = resolvePayoutBank(house, state.account);
    const text = buildDebtReminderZaloMessage({
      room,
      cycle,
      bank,
      publicUrl: buildPublicInvoiceShareUrl(cycle.publicToken),
    });
    await Clipboard.setStringAsync(text);
    const phone = room.tenantPhone.replace(/[^\d]/g, '');
    if (phone) {
      const zaloUrl = `https://zalo.me/${phone}`;
      const supported = await Linking.canOpenURL(zaloUrl);
      if (supported) {
        await Linking.openURL(zaloUrl);
        return;
      }
    }
    Alert.alert('Đã sao chép lời nhắc nợ', 'Tin nhắn nhắc thanh toán đã được copy để dán vào Zalo.');
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <HouseFilterBar />

      <ScrollView contentContainerStyle={styles.container}>
        {/* Top quick action banners */}
        <View style={styles.topRow}>
          <TouchableOpacity
            onPress={() => router.push('/collect/walk')}
            style={[styles.quickCard, { backgroundColor: colors.primary }]}
          >
            <Footprints size={20} color="#FFF" />
            <View style={{ flex: 1 }}>
              <Text style={styles.quickCardTitle}>Đi chốt lần lượt</Text>
              <Text style={styles.quickCardSub}>
                {pendingMeterItems.length} phòng chờ chốt
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => router.push('/collect/revenue')}
            style={[styles.quickCard, { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1 }]}
          >
            <BarChart3 size={20} color={colors.primary} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.quickCardTitle, { color: colors.text }]}>Báo cáo</Text>
              <Text style={[styles.quickCardSub, { color: colors.textMuted }]}>
                Doanh thu & Excel
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          onPress={() => setBatchModalOpen(true)}
          style={[
            styles.quickCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.primary,
              borderWidth: 1,
              marginBottom: 4,
            },
          ]}
        >
          <RotateCw size={18} color={colors.primary} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.quickCardTitle, { color: colors.primary }]}>
              Mở kỳ mới cho cả nhà trọ
            </Text>
            <Text style={[styles.quickCardSub, { color: colors.textSecondary }]}>
              {doneMeterItems.length} phòng đủ chỉ số sẵn sàng · {pendingMeterItems.length} phòng giữ nguyên
            </Text>
          </View>
        </TouchableOpacity>

        {openUnmatched.length > 0 ? (
          <View
            style={{
              backgroundColor: '#FFFBEB',
              borderColor: '#F59E0B',
              borderWidth: 1,
              borderRadius: 12,
              padding: 12,
              gap: 8,
            }}
          >
            <Text style={{ color: '#92400E', fontWeight: '800', fontSize: 13.5 }}>
              Giao dịch chờ gán phòng ({openUnmatched.length})
            </Text>
            {openUnmatched.map((tx) => {
              const suggestedMatch =
                unpaidCollectItems.find((x) => Math.abs(x.remaining - tx.amount) <= 5000) ??
                [...unpaidCollectItems].sort(
                  (a, b) => Math.abs(a.remaining - tx.amount) - Math.abs(b.remaining - tx.amount)
                )[0];
              return (
                <View
                  key={tx.id}
                  style={{
                    backgroundColor: colors.surface,
                    borderRadius: 12,
                    padding: 10,
                    borderWidth: 1,
                    borderColor: colors.warning,
                    gap: 6,
                  }}
                >
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={{ fontWeight: '800', color: colors.success, fontSize: 15 }}>
                      +{formatVnd(tx.amount)}
                    </Text>
                    <Text style={{ fontSize: 12, color: colors.textMuted }}>{tx.gateway}</Text>
                  </View>
                  <Text style={{ fontSize: 13, color: colors.textSecondary }} numberOfLines={2}>
                    {tx.content || 'Không có nội dung chuyển khoản'}
                  </Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                    {suggestedMatch ? (
                      <TouchableOpacity
                        onPress={() => void assignUnmatchedTransfer(tx.id, suggestedMatch.cycle.id)}
                        style={{
                          flex: 1,
                          minHeight: 44,
                          backgroundColor: colors.brand,
                          borderRadius: 999,
                          paddingHorizontal: 12,
                          justifyContent: 'center',
                          alignItems: 'center',
                        }}
                      >
                        <Text style={{ color: colors.onBrand, fontWeight: '700', fontSize: 13 }}>
                          Khớp gợi ý: {suggestedMatch.room.roomCode}
                        </Text>
                      </TouchableOpacity>
                    ) : null}
                    <TouchableOpacity
                      onPress={() => setAssignTarget(tx)}
                      style={{
                        minHeight: 44,
                        backgroundColor: colors.primary,
                        borderRadius: 999,
                        paddingHorizontal: 14,
                        justifyContent: 'center',
                        alignItems: 'center',
                      }}
                    >
                      <Text style={{ color: colors.primaryText, fontWeight: '700', fontSize: 13 }}>
                        Chọn phòng
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => void dismissUnmatchedTransfer(tx.id)}
                      style={{
                        minHeight: 44,
                        borderColor: colors.border,
                        borderWidth: 1,
                        borderRadius: 999,
                        paddingHorizontal: 12,
                        justifyContent: 'center',
                        alignItems: 'center',
                      }}
                    >
                      <Text style={{ color: colors.textSecondary, fontWeight: '600', fontSize: 13 }}>Ẩn</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </View>
        ) : null}

        {/* Primary Mode Switcher */}
        <View style={[styles.segmented, { backgroundColor: colors.surfaceSecondary }]}>
          <TouchableOpacity
            onPress={() => setTabMode('meter')}
            style={[
              styles.segTab,
              tabMode === 'meter' && { backgroundColor: colors.surface },
            ]}
          >
            <Gauge size={16} color={tabMode === 'meter' ? colors.primary : colors.textMuted} />
            <Text
              style={{
                fontWeight: '700',
                fontSize: 14,
                color: tabMode === 'meter' ? colors.primary : colors.textSecondary,
              }}
            >
              Chốt số ({pendingMeterItems.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setTabMode('collect')}
            style={[
              styles.segTab,
              tabMode === 'collect' && { backgroundColor: colors.surface },
            ]}
          >
            <Wallet size={16} color={tabMode === 'collect' ? colors.primary : colors.textMuted} />
            <Text
              style={{
                fontWeight: '700',
                fontSize: 14,
                color: tabMode === 'collect' ? colors.primary : colors.textSecondary,
              }}
            >
              Thu tiền ({unpaidCollectItems.length})
            </Text>
          </TouchableOpacity>
        </View>

        {tabMode === 'meter' ? (
          <>
            <View style={styles.subFilterRow}>
              <TouchableOpacity
                onPress={() => setMeterFilter('pending')}
                style={[
                  styles.subChip,
                  {
                    backgroundColor: meterFilter === 'pending' ? colors.primary : colors.surface,
                    borderColor: meterFilter === 'pending' ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={{
                    color: meterFilter === 'pending' ? '#FFF' : colors.textSecondary,
                    fontWeight: '700',
                    fontSize: 13,
                  }}
                >
                  Chờ chốt ({pendingMeterItems.length})
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setMeterFilter('done')}
                style={[
                  styles.subChip,
                  {
                    backgroundColor: meterFilter === 'done' ? colors.primary : colors.surface,
                    borderColor: meterFilter === 'done' ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={{
                    color: meterFilter === 'done' ? '#FFF' : colors.textSecondary,
                    fontWeight: '700',
                    fontSize: 13,
                  }}
                >
                  Đã chốt ({doneMeterItems.length})
                </Text>
              </TouchableOpacity>
            </View>

            {(meterFilter === 'pending' ? pendingMeterItems : doneMeterItems).length === 0 ? (
              <View style={[styles.emptyBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={{ color: colors.text, fontWeight: '700', fontSize: 15 }}>
                  {meterFilter === 'pending'
                    ? 'Không còn phòng cần chốt'
                    : 'Chưa có phòng đã chốt'}
                </Text>
                <Text style={{ color: colors.textMuted, fontSize: 13, textAlign: 'center' }}>
                  {meterFilter === 'pending'
                    ? 'Tất cả phòng đang thuê đã được ghi đủ chỉ số kỳ này.'
                    : 'Chọn phòng ở mục Chờ chốt để nhập chỉ số điện nước.'}
                </Text>
              </View>
            ) : (
              (meterFilter === 'pending' ? pendingMeterItems : doneMeterItems).map(
                ({ room, cycle }) => (
                  <TouchableOpacity
                    key={room.id}
                    onPress={() => router.push(`/collect/${room.id}`)}
                    style={[styles.itemCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
                  >
                    <View style={styles.betweenRow}>
                      <View>
                        <Text style={[styles.roomTitle, { color: colors.text }]}>
                          {room.roomCode} · {room.tenantName}
                        </Text>
                        <Text style={{ color: colors.textMuted, fontSize: 12.5, marginTop: 2 }}>
                          Lịch chốt ngày {room.meterDay} · Kỳ {cycle.cycleLabel}
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.badge,
                          {
                            backgroundColor:
                              meterFilter === 'pending' ? colors.warningSoft : colors.successSoft,
                          },
                        ]}
                      >
                        <Text
                          style={{
                            fontSize: 12,
                            fontWeight: '700',
                            color: meterFilter === 'pending' ? colors.warning : colors.success,
                          }}
                        >
                          {meterFilter === 'pending' ? 'Chốt ngay ›' : 'Sửa chỉ số'}
                        </Text>
                      </View>
                    </View>

                    <View style={[styles.meterGrid, { backgroundColor: colors.surfaceSecondary }]}>
                      <Text style={{ color: colors.textSecondary, fontSize: 12.5 }}>
                        ⚡ Điện: {cycle.prevElectric} →{' '}
                        <Text style={{ fontWeight: '700', color: colors.text }}>
                          {cycle.currElectric !== null ? cycle.currElectric : '…'}
                        </Text>
                      </Text>
                      <Text style={{ color: colors.textSecondary, fontSize: 12.5 }}>
                        💧 Nước:{' '}
                        {room.trackWaterMeter
                          ? `${cycle.prevWater} → ${
                              cycle.currWater !== null ? cycle.currWater : '…'
                            }`
                          : 'Khoán'}
                      </Text>
                    </View>
                  </TouchableOpacity>
                )
              )
            )}
          </>
        ) : (
          <>
            <View style={styles.subFilterRow}>
              <TouchableOpacity
                onPress={() => setCollectFilter('unpaid')}
                style={[
                  styles.subChip,
                  {
                    backgroundColor: collectFilter === 'unpaid' ? colors.primary : colors.surface,
                    borderColor: collectFilter === 'unpaid' ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={{
                    color: collectFilter === 'unpaid' ? '#FFF' : colors.textSecondary,
                    fontWeight: '700',
                    fontSize: 13,
                  }}
                >
                  Chưa thu / Còn thiếu ({unpaidCollectItems.length})
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setCollectFilter('paid')}
                style={[
                  styles.subChip,
                  {
                    backgroundColor: collectFilter === 'paid' ? colors.primary : colors.surface,
                    borderColor: collectFilter === 'paid' ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={{
                    color: collectFilter === 'paid' ? '#FFF' : colors.textSecondary,
                    fontWeight: '700',
                    fontSize: 13,
                  }}
                >
                  Đã thu đủ ({paidCollectItems.length})
                </Text>
              </TouchableOpacity>
            </View>

            {(collectFilter === 'unpaid' ? unpaidCollectItems : paidCollectItems).length === 0 ? (
              <View style={[styles.emptyBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={{ color: colors.text, fontWeight: '700', fontSize: 15 }}>
                  {collectFilter === 'unpaid' ? 'Chưa có phòng cần thu' : 'Chưa có phòng đã thu đủ'}
                </Text>
                <Text style={{ color: colors.textMuted, fontSize: 13, textAlign: 'center' }}>
                  Chốt chỉ số điện nước trước để tính tổng hoá đơn cần thu.
                </Text>
              </View>
            ) : (
              (collectFilter === 'unpaid' ? unpaidCollectItems : paidCollectItems).map(
                ({ room, cycle, remaining }) => (
                  <View
                    key={room.id}
                    style={[styles.itemCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
                  >
                    <TouchableOpacity
                      onPress={() => router.push(`/invoice/${cycle.id}`)}
                      style={styles.betweenRow}
                    >
                      <View>
                        <Text style={[styles.roomTitle, { color: colors.text }]}>
                          {room.roomCode} · {room.tenantName}
                        </Text>
                        <Text style={{ color: colors.textMuted, fontSize: 12.5, marginTop: 2 }}>
                          Tổng {formatVnd(cycle.totalAmount)} · Kỳ {cycle.cycleLabel}
                        </Text>
                      </View>
                      <View style={{ alignItems: 'flex-end' }}>
                        <Text
                          style={{
                            fontSize: 15,
                            fontWeight: '800',
                            color: remaining > 0 ? colors.danger : colors.success,
                          }}
                        >
                          {remaining > 0 ? `Còn ${formatVnd(remaining)}` : 'Đã thu đủ'}
                        </Text>
                        {cycle.paidAmount > 0 && remaining > 0 && (
                          <Text style={{ fontSize: 11.5, color: colors.success }}>
                            Đã CK {formatVnd(cycle.paidAmount)}
                          </Text>
                        )}
                      </View>
                    </TouchableOpacity>

                    <View style={styles.actionRow}>
                      {remaining > 0 && (
                        <>
                          <TouchableOpacity
                            onPress={() => confirmFullPayment(room, cycle)}
                            style={[styles.actBtn, { backgroundColor: colors.success }]}
                          >
                            <CheckCircle2 size={14} color="#FFF" />
                            <Text style={styles.actBtnPrimaryText}>Đã thu đủ</Text>
                          </TouchableOpacity>

                          <TouchableOpacity
                            onPress={() => setPartialTarget({ room, cycle })}
                            style={[styles.actBtnOutline, { borderColor: colors.border }]}
                          >
                            <Text style={{ color: colors.text, fontSize: 12.5, fontWeight: '700' }}>
                              Đóng 1 phần
                            </Text>
                          </TouchableOpacity>

                          <TouchableOpacity
                            onPress={() => void handleDebtReminder(room, cycle)}
                            style={[styles.actBtnOutline, { borderColor: colors.brandAccent }]}
                          >
                            <MessageCircle size={13} color={colors.brandAccent} />
                            <Text style={{ color: colors.brandAccent, fontSize: 12.5, fontWeight: '700' }}>
                              Nhắc nợ
                            </Text>
                          </TouchableOpacity>
                        </>
                      )}

                      <TouchableOpacity
                        onPress={() => setNextCycleTarget({ room, cycle })}
                        style={[styles.actBtnOutline, { borderColor: colors.primary }]}
                      >
                        <RotateCw size={13} color={colors.primary} />
                        <Text style={{ color: colors.primary, fontSize: 12.5, fontWeight: '700' }}>
                          Mở kỳ tiếp
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        onPress={() => setVacateTarget({ room, cycle })}
                        style={[styles.actBtnOutline, { borderColor: colors.border }]}
                      >
                        <LogOut size={13} color={colors.danger} />
                      </TouchableOpacity>
                    </View>
                  </View>
                )
              )
            )}
          </>
        )}
      </ScrollView>

      <PartialPaymentModal
        visible={Boolean(partialTarget)}
        room={partialTarget?.room ?? null}
        cycle={partialTarget?.cycle ?? null}
        onClose={() => setPartialTarget(null)}
      />

      <CycleOpenModal
        visible={Boolean(nextCycleTarget)}
        room={nextCycleTarget?.room ?? null}
        cycle={nextCycleTarget?.cycle ?? null}
        onClose={() => setNextCycleTarget(null)}
      />

      <VacateRoomModal
        visible={Boolean(vacateTarget)}
        room={vacateTarget?.room ?? null}
        cycle={vacateTarget?.cycle}
        onClose={() => setVacateTarget(null)}
      />

      <ConfirmSheetModal
        visible={Boolean(fullPayTarget)}
        title={`Xác nhận đã thu ${fullPayTarget?.room.roomCode ?? ''}?`}
        message={
          fullPayTarget
            ? `${fullPayTarget.room.tenantName} · ghi nhận đóng đủ ${formatVnd(
                Math.max(0, fullPayTarget.cycle.totalAmount - fullPayTarget.cycle.paidAmount)
              )}.`
            : ''
        }
        confirmLabel="Đã thu đủ"
        tone="success"
        onConfirm={() => {
          if (fullPayTarget) {
            return recordFullPayment(fullPayTarget.cycle.id);
          }
        }}
        onClose={() => setFullPayTarget(null)}
      />

      <BatchRolloverModal
        visible={batchModalOpen}
        onClose={() => setBatchModalOpen(false)}
        onCompleted={({ openedCount, skippedCount }) => {
          Alert.alert(
            'Đã mở kỳ mới',
            `Đã chuyển sang kỳ mới cho ${openedCount} phòng.${skippedCount > 0 ? ` ${skippedCount} phòng chưa đủ chỉ số vẫn giữ nguyên.` : ''}`
          );
        }}
      />

      <Modal
        visible={Boolean(assignTarget)}
        animationType="slide"
        transparent
        onRequestClose={() => setAssignTarget(null)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(15, 23, 42, 0.45)',
            justifyContent: 'flex-end',
          }}
        >
          <View
            style={{
              maxHeight: '75%',
              backgroundColor: colors.surface,
              borderTopLeftRadius: 18,
              borderTopRightRadius: 18,
              padding: 16,
              gap: 10,
            }}
          >
            <Text style={{ fontSize: 16, fontWeight: '800', color: colors.text }}>
              Chọn phòng để gán +{assignTarget ? formatVnd(assignTarget.amount) : ''}
            </Text>
            <ScrollView contentContainerStyle={{ gap: 8 }}>
              {items.map(({ room, cycle, remaining }) => (
                <TouchableOpacity
                  key={cycle.id}
                  onPress={() => {
                    if (!assignTarget) return;
                    void assignUnmatchedTransfer(assignTarget.id, cycle.id);
                    setAssignTarget(null);
                  }}
                  style={{
                    borderWidth: 1,
                    borderColor: colors.border,
                    borderRadius: 10,
                    padding: 12,
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <View>
                    <Text style={{ fontWeight: '700', color: colors.text }}>
                      {room.roomCode} · {room.tenantName}
                    </Text>
                    <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                      Kỳ {cycle.cycleLabel} · Còn thiếu {formatVnd(remaining)}
                    </Text>
                  </View>
                  <Text style={{ color: colors.primary, fontWeight: '700' }}>Chọn</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <TouchableOpacity
              onPress={() => setAssignTarget(null)}
              style={{
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: 10,
                paddingVertical: 11,
                alignItems: 'center',
              }}
            >
              <Text style={{ color: colors.textSecondary, fontWeight: '700' }}>Đóng</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 14, paddingBottom: 48 },
  topRow: { flexDirection: 'row', gap: 10 },
  quickCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    borderRadius: 14,
  },
  quickCardTitle: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  quickCardSub: { color: 'rgba(255,255,255,0.85)', fontSize: 12, marginTop: 1 },
  segmented: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: 12,
    gap: 4,
  },
  segTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 9,
  },
  subFilterRow: { flexDirection: 'row', gap: 8 },
  subChip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  itemCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  betweenRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  roomTitle: { fontSize: 16, fontWeight: '800' },
  badge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  meterGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  actionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 2 },
  actBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  actBtnPrimaryText: { color: '#FFF', fontSize: 12.5, fontWeight: '700' },
  actBtnOutline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  emptyBox: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 26,
    alignItems: 'center',
    gap: 6,
  },
});
