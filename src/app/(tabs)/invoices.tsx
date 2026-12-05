import React, { useMemo, useState } from 'react';
import {
  Alert,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import { Check, Eye, MessageCircle, QrCode } from 'lucide-react-native';
import { useApp } from '@/context/AppContext';
import { HouseFilterBar } from '@/components/pt/HouseFilterBar';
import { isCycleMeterComplete } from '@/utils/pricing';
import { formatVnd } from '@/utils/format';
import { buildInvoiceZaloMessage, resolvePayoutBank } from '@/utils/vietqr';
import { buildPublicInvoiceShareUrl } from '@/services/publicInvoice';
import { ConfirmSheetModal } from '@/components/pt/ActionSheets';

type InvoiceFilter = 'unsent' | 'sent' | 'pending_meter';

export default function InvoicesScreen() {
  const { state, colors, selectedHouseId, markInvoiceSent, batchMarkInvoicesSent } = useApp();
  const router = useRouter();
  const [tab, setTab] = useState<InvoiceFilter>('unsent');
  const [batchSentModalOpen, setBatchSentModalOpen] = useState(false);

  const houseMap = useMemo(
    () => new Map(state.houses.map((h) => [h.id, h])),
    [state.houses]
  );

  const records = useMemo(() => {
    const openMap = new Map(
      state.cycles.filter((c) => c.status === 'open').map((c) => [c.roomId, c])
    );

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
        return openMap.has(r.id);
      })
      .map((room) => {
        const cycle = openMap.get(room.id)!;
        const meterDone = isCycleMeterComplete(cycle, room, state.account);
        const house = room.houseId ? houseMap.get(room.houseId) : undefined;
        const bank = resolvePayoutBank(house, state.account);
        return { room, cycle, meterDone, house, bank };
      });
  }, [houseMap, selectedHouseId, state.account, state.cycles, state.rooms]);

  const unsentList = records.filter((x) => x.meterDone && !x.cycle.invoiceSent);
  const sentList = records.filter((x) => x.meterDone && x.cycle.invoiceSent);
  const pendingList = records.filter((x) => !x.meterDone);

  const activeList =
    tab === 'unsent' ? unsentList : tab === 'sent' ? sentList : pendingList;

  const handleCopyAndOpenZalo = async (item: (typeof records)[number]) => {
    const text = buildInvoiceZaloMessage({
      houseName: item.house?.name ?? '',
      room: item.room,
      cycle: item.cycle,
      bank: item.bank,
      publicUrl: buildPublicInvoiceShareUrl(item.cycle.publicToken),
    });
    await Clipboard.setStringAsync(text);
    await markInvoiceSent(item.cycle.id, true);

    const phone = item.room.tenantPhone.replace(/[^\d]/g, '');
    if (phone) {
      const zaloUrl = `https://zalo.me/${phone}`;
      const supported = await Linking.canOpenURL(zaloUrl);
      if (supported) {
        await Linking.openURL(zaloUrl);
        return;
      }
    }
    Alert.alert('Đã sao chép hoá đơn', 'Nội dung hoá đơn đã được copy — hãy dán vào chat Zalo của khách.');
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <HouseFilterBar />

      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.filterRow}>
          {(
            [
              ['unsent', `Chưa gửi (${unsentList.length})`],
              ['sent', `Đã gửi (${sentList.length})`],
              ['pending_meter', `Chưa chốt (${pendingList.length})`],
            ] as const
          ).map(([k, lbl]) => {
            const active = tab === k;
            return (
              <TouchableOpacity
                key={k}
                onPress={() => setTab(k)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? colors.primary : colors.surface,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={{
                    color: active ? '#FFF' : colors.textSecondary,
                    fontSize: 13,
                    fontWeight: '700',
                  }}
                >
                  {lbl}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {tab === 'unsent' && unsentList.length > 0 ? (
          <TouchableOpacity
            onPress={() => setBatchSentModalOpen(true)}
            style={[
              styles.chip,
              {
                backgroundColor: colors.surface,
                borderColor: colors.primary,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                marginBottom: 10,
                minHeight: 44,
              },
            ]}
          >
            <Check size={15} color={colors.primary} />
            <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 13 }}>
              Đánh dấu đã gửi tất cả ({unsentList.length})
            </Text>
          </TouchableOpacity>
        ) : null}

        {activeList.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={{ color: colors.text, fontWeight: '800', fontSize: 16 }}>
              {tab === 'unsent'
                ? 'Không còn hoá đơn chờ gửi'
                : tab === 'sent'
                ? 'Chưa gửi hoá đơn nào'
                : 'Không có phòng chờ chốt'}
            </Text>
            <Text style={{ color: colors.textMuted, fontSize: 13.5, textAlign: 'center' }}>
              {tab === 'unsent'
                ? 'Chốt chỉ số điện nước trước hoặc xem các hoá đơn ở mục Đã gửi.'
                : 'Chọn phòng ở mục Chưa gửi để tải ảnh VietQR và gửi Zalo cho khách.'}
            </Text>
          </View>
        ) : (
          activeList.map((item) => {
            const { room, cycle, meterDone, bank } = item;
            return (
              <View
                key={cycle.id}
                style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
              >
                <TouchableOpacity
                  onPress={() =>
                    meterDone
                      ? router.push(`/invoice/${cycle.id}`)
                      : router.push(`/collect/${room.id}`)
                  }
                  style={styles.betweenRow}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.roomTitle, { color: colors.text }]}>
                      {room.roomCode} · {room.tenantName}
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 3 }}>
                      <Text style={{ color: colors.textMuted, fontSize: 12.5 }}>
                        Kỳ {cycle.cycleLabel}
                      </Text>
                      {bank && (
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                          <QrCode size={12} color={colors.primary} />
                          <Text style={{ color: colors.primary, fontSize: 11.5, fontWeight: '700' }}>
                            VietQR
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>

                  <Text style={[styles.totalText, { color: colors.primary }]}>
                    {meterDone ? formatVnd(cycle.totalAmount) : 'Chưa đủ số'}
                  </Text>
                </TouchableOpacity>

                {meterDone ? (
                  <View style={styles.btnRow}>
                    <TouchableOpacity
                      onPress={() => router.push(`/invoice/${cycle.id}`)}
                      style={[styles.outlineBtn, { borderColor: colors.border }]}
                    >
                      <Eye size={14} color={colors.text} />
                      <Text style={{ color: colors.text, fontSize: 12.5, fontWeight: '700' }}>
                        Xem ảnh & QR
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => handleCopyAndOpenZalo(item)}
                      style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
                    >
                      <MessageCircle size={14} color="#FFF" />
                      <Text style={{ color: '#FFF', fontSize: 12.5, fontWeight: '700' }}>
                        Copy & Mở Zalo
                      </Text>
                    </TouchableOpacity>

                    {!cycle.invoiceSent && (
                      <TouchableOpacity
                        onPress={() => markInvoiceSent(cycle.id, true)}
                        style={[styles.outlineBtn, { borderColor: colors.success }]}
                      >
                        <Check size={14} color={colors.success} />
                        <Text style={{ color: colors.success, fontSize: 12.5, fontWeight: '700' }}>
                          Đã gửi
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                ) : (
                  <TouchableOpacity
                    onPress={() => router.push(`/collect/${room.id}`)}
                    style={[styles.primaryBtn, { backgroundColor: colors.warning, alignSelf: 'flex-start' }]}
                  >
                    <Text style={{ color: colors.primaryText, fontSize: 12.5, fontWeight: '700' }}>
                      Chốt điện nước trước để tạo hoá đơn ›
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            );
          })
        )}
      </ScrollView>

      <ConfirmSheetModal
        visible={batchSentModalOpen}
        title={`Đánh dấu đã gửi ${unsentList.length} hoá đơn?`}
        message="Toàn bộ hoá đơn đã chốt đủ chỉ số sẽ chuyển sang mục Đã gửi."
        confirmLabel="Đánh dấu đã gửi"
        onConfirm={() => batchMarkInvoicesSent(unsentList.map((i) => i.cycle.id)).then(() => undefined)}
        onClose={() => setBatchSentModalOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 12, paddingBottom: 48 },
  filterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, borderWidth: 1 },
  card: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 12 },
  betweenRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  roomTitle: { fontSize: 16, fontWeight: '800' },
  totalText: { fontSize: 16, fontWeight: '800' },
  btnRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  outlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  emptyCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 26,
    alignItems: 'center',
    gap: 6,
  },
});
