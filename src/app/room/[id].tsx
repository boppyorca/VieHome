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
import { Image } from 'expo-image';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import {
  Archive,
  Edit3,
  FileText,
  Gauge,
  LogOut,
  MessageCircle,
  Phone,
  Trash2,
  UserPlus,
} from 'lucide-react-native';
import { useApp } from '@/context/AppContext';
import { VacateRoomModal } from '@/components/pt/ActionSheets';
import { formatDateVi, formatVnd, getContractStatus } from '@/utils/format';
import { isCycleMeterComplete } from '@/utils/pricing';

export default function RoomDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, colors, archiveRoom, deleteRoomPermanently } = useApp();
  const router = useRouter();
  const [showVacate, setShowVacate] = useState(false);

  const room = state.rooms.find((r) => r.id === id);
  const house = room?.houseId ? state.houses.find((h) => h.id === room.houseId) : undefined;

  const roomCycles = useMemo(
    () =>
      state.cycles
        .filter((c) => c.roomId === id)
        .sort((a, b) => b.cycleMonth.localeCompare(a.cycleMonth)),
    [id, state.cycles]
  );

  const openCycle = roomCycles.find((c) => c.status === 'open');
  const closedCycles = roomCycles.filter((c) => c.status === 'closed');

  if (!room) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: colors.textMuted, fontSize: 15 }}>Không tìm thấy phòng.</Text>
      </View>
    );
  }

  const contract = getContractStatus(room.contractUntil);
  const meterComplete = openCycle
    ? isCycleMeterComplete(openCycle, room, state.account)
    : false;
  const remaining = openCycle ? Math.max(0, openCycle.totalAmount - openCycle.paidAmount) : 0;

  const confirmArchive = () => {
    Alert.alert(
      `Lưu trữ ${room.roomCode}?`,
      'Phòng sẽ ẩn khỏi danh sách. Lịch sử kỳ cũ vẫn được giữ. Bạn có thể thêm lại cùng tên phòng sau.',
      [
        { text: 'Huỷ', style: 'cancel' },
        {
          text: 'Lưu trữ',
          onPress: async () => {
            await archiveRoom(room.id);
            router.back();
          },
        },
      ]
    );
  };

  const confirmDelete = () => {
    Alert.alert(
      `Xoá phòng ${room.roomCode}?`,
      'Xoá vĩnh viễn phòng và lịch sử kỳ thu. Không thể hoàn tác.',
      [
        { text: 'Huỷ', style: 'cancel' },
        {
          text: 'Xoá vĩnh viễn',
          style: 'destructive',
          onPress: async () => {
            await deleteRoomPermanently(room.id);
            router.back();
          },
        },
      ]
    );
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: `Phòng ${room.roomCode}`,
          headerRight: () => (
            <TouchableOpacity
              onPress={() => router.push(`/room/${room.id}/edit`)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
            >
              <Edit3 size={16} color={colors.primary} />
              <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 15 }}>Sửa</Text>
            </TouchableOpacity>
          ),
        }}
      />

      <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={styles.container}>
        {room.photoUri && (
          <Image source={{ uri: room.photoUri }} style={styles.bannerPhoto} contentFit="cover" />
        )}

        {/* Header summary card */}
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.betweenRow}>
            <View>
              <Text style={[styles.roomTitle, { color: colors.text }]}>
                Phòng {room.roomCode} · Tầng {room.floor}
              </Text>
              <Text style={{ color: colors.textMuted, fontSize: 13, marginTop: 2 }}>
                {house ? house.name : 'Chưa gán nhà trọ'}
              </Text>
            </View>
            <View
              style={[
                styles.statusPill,
                {
                  backgroundColor:
                    room.status === 'occupied' ? colors.successSoft : colors.warningSoft,
                },
              ]}
            >
              <Text
                style={{
                  color: room.status === 'occupied' ? colors.success : colors.warning,
                  fontWeight: '800',
                  fontSize: 12.5,
                }}
              >
                {room.status === 'occupied' ? 'Đang thuê' : 'Phòng trống'}
              </Text>
            </View>
          </View>

          {Boolean(room.notes) && (
            <Text style={{ color: colors.textSecondary, fontSize: 13.5, lineHeight: 19 }}>
              {room.notes}
            </Text>
          )}

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          {room.status === 'occupied' ? (
            <View style={{ gap: 8 }}>
              <InfoRow label="Người thuê" value={`${room.tenantName} (${room.residentsCount} người)`} />
              <InfoRow label="SĐT Zalo" value={room.tenantPhone || 'Chưa có SĐT'} />
              <InfoRow label="Tiền phòng" value={`${formatVnd(room.rent)} / tháng`} />
              <InfoRow label="Tiền cọc" value={formatVnd(room.deposit)} />
              <InfoRow label="Hợp đồng" value={contract.label} />
              <InfoRow
                label="Lịch hàng tháng"
                value={`Chốt ngày ${room.meterDay} · Thu ngày ${room.collectDay}`}
              />

              {Boolean(room.tenantPhone) && (
                <View style={styles.contactBtnRow}>
                  <TouchableOpacity
                    onPress={() => Linking.openURL(`tel:${room.tenantPhone}`)}
                    style={[styles.contactBtn, { borderColor: colors.border }]}
                  >
                    <Phone size={15} color={colors.primary} />
                    <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 13 }}>
                      Gọi điện
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() =>
                      Linking.openURL(`https://zalo.me/${room.tenantPhone.replace(/[^\d]/g, '')}`)
                    }
                    style={[styles.contactBtn, { borderColor: colors.border }]}
                  >
                    <MessageCircle size={15} color={colors.primary} />
                    <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 13 }}>
                      Mở Zalo
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          ) : (
            <View style={{ gap: 10 }}>
              <Text style={{ color: colors.textSecondary, fontSize: 14 }}>
                Phòng đang Trống · Chỉ số bàn giao hiện tại: Điện {room.prevElectric} kWh · Nước{' '}
                {room.prevWater} m³.
              </Text>
              <TouchableOpacity
                onPress={() => router.push(`/room/${room.id}/relet`)}
                style={[styles.primaryActionBtn, { backgroundColor: colors.primary }]}
              >
                <UserPlus size={18} color="#FFF" />
                <Text style={{ color: '#FFF', fontWeight: '800', fontSize: 15 }}>
                  Cho thuê phòng (Thêm khách mới)
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Current Open Cycle Card */}
        {room.status === 'occupied' && openCycle && (
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.betweenRow}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Kỳ hiện tại · {openCycle.cycleLabel}
              </Text>
              <Text
                style={{
                  fontWeight: '800',
                  fontSize: 15,
                  color: !meterComplete
                    ? colors.warning
                    : remaining === 0
                    ? colors.success
                    : colors.danger,
                }}
              >
                {!meterComplete
                  ? 'Chưa chốt đủ số'
                  : remaining === 0
                  ? 'Đã thu đủ'
                  : `Còn phải thu ${formatVnd(remaining)}`}
              </Text>
            </View>

            <InfoRow
              label="Chỉ số điện"
              value={`${openCycle.prevElectric} → ${
                openCycle.currElectric !== null ? openCycle.currElectric : 'Chưa chốt'
              }`}
            />
            <InfoRow
              label="Chỉ số nước"
              value={
                room.trackWaterMeter
                  ? `${openCycle.prevWater} → ${
                      openCycle.currWater !== null ? openCycle.currWater : 'Chưa chốt'
                    }`
                  : 'Nước khoán'
              }
            />
            <InfoRow label="Tổng hoá đơn" value={formatVnd(openCycle.totalAmount)} />

            <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
              <TouchableOpacity
                onPress={() => router.push(`/collect/${room.id}`)}
                style={[styles.primaryActionBtn, { flex: 1, backgroundColor: colors.primary }]}
              >
                <Gauge size={16} color="#FFF" />
                <Text style={{ color: '#FFF', fontWeight: '700', fontSize: 13.5 }}>
                  {meterComplete ? 'Sửa chỉ số' : 'Chốt điện nước'}
                </Text>
              </TouchableOpacity>

              {meterComplete && (
                <TouchableOpacity
                  onPress={() => router.push(`/invoice/${openCycle.id}`)}
                  style={[
                    styles.secondaryActionBtn,
                    { flex: 1, borderColor: colors.primary, backgroundColor: colors.primarySoft },
                  ]}
                >
                  <FileText size={16} color={colors.primary} />
                  <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 13.5 }}>
                    Xem hoá đơn
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}

        {/* Historical Cycles */}
        {closedCycles.length > 0 && (
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Lịch sử kỳ thu ({closedCycles.length})
            </Text>
            {closedCycles.map((c) => (
              <TouchableOpacity
                key={c.id}
                onPress={() => router.push(`/invoice/${c.id}`)}
                style={[styles.histRow, { borderTopColor: colors.border }]}
              >
                <View>
                  <Text style={{ color: colors.text, fontWeight: '700', fontSize: 14 }}>
                    Kỳ {c.cycleLabel} · {c.tenantName}
                  </Text>
                  <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                    Điện {c.prevElectric}→{c.currElectric ?? '—'} · Nước {c.prevWater}→
                    {c.currWater ?? '—'}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={{ color: colors.text, fontWeight: '800', fontSize: 14 }}>
                    {formatVnd(c.totalAmount)}
                  </Text>
                  <Text style={{ color: colors.success, fontSize: 11.5, fontWeight: '600' }}>
                    Đã thu {formatVnd(c.paidAmount)}
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Room lifecycle actions */}
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Quản lý phòng</Text>

          {room.status === 'occupied' && (
            <TouchableOpacity
              onPress={() => setShowVacate(true)}
              style={[styles.manageRow, { borderColor: colors.border }]}
            >
              <LogOut size={17} color={colors.warning} />
              <Text style={{ color: colors.text, fontWeight: '700', fontSize: 14 }}>
                Trả phòng (Kết thúc thuê & hoàn cọc)
              </Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            onPress={confirmArchive}
            style={[styles.manageRow, { borderColor: colors.border }]}
          >
            <Archive size={17} color={colors.textSecondary} />
            <Text style={{ color: colors.text, fontWeight: '600', fontSize: 14 }}>
              Lưu trữ phòng (Ẩn nhưng giữ lịch sử kỳ)
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={confirmDelete}
            style={[styles.manageRow, { borderColor: colors.dangerSoft }]}
          >
            <Trash2 size={17} color={colors.danger} />
            <Text style={{ color: colors.danger, fontWeight: '700', fontSize: 14 }}>
              Xoá phòng vĩnh viễn
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <VacateRoomModal
        visible={showVacate}
        room={room}
        cycle={openCycle}
        onClose={() => setShowVacate(false)}
      />
    </>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  const { colors } = useApp();
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
      <Text style={{ color: colors.textMuted, fontSize: 13.5 }}>{label}</Text>
      <Text style={{ color: colors.text, fontSize: 13.5, fontWeight: '600', flexShrink: 1, textAlign: 'right' }}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 14, paddingBottom: 48 },
  bannerPhoto: { width: '100%', height: 180, borderRadius: 16 },
  card: { borderRadius: 16, borderWidth: 1, padding: 16, gap: 12 },
  betweenRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  roomTitle: { fontSize: 18, fontWeight: '800' },
  statusPill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  divider: { height: 1 },
  contactBtnRow: { flexDirection: 'row', gap: 10, marginTop: 6 },
  contactBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  sectionTitle: { fontSize: 15.5, fontWeight: '800' },
  primaryActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 10,
  },
  secondaryActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  histRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 10,
    borderTopWidth: 1,
  },
  manageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
});
