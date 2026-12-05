import React, { useMemo } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { AlertCircle, CheckCircle2, RotateCw, X } from 'lucide-react-native';
import { useApp } from '@/context/AppContext';
import { buildBatchRolloverPreview } from '@/utils/batchRollover';
import { formatVnd } from '@/utils/format';

interface BatchRolloverModalProps {
  visible: boolean;
  onClose: () => void;
  onCompleted: (result: { openedCount: number; skippedCount: number }) => void;
}

export function BatchRolloverModal({
  visible,
  onClose,
  onCompleted,
}: BatchRolloverModalProps) {
  const { state, colors, selectedHouseId, batchOpenNextCycles } = useApp();

  const preview = useMemo(
    () =>
      buildBatchRolloverPreview(
        state.rooms,
        state.cycles,
        state.account,
        selectedHouseId
      ),
    [state.rooms, state.cycles, state.account, selectedHouseId]
  );

  const handleConfirm = async () => {
    const res = await batchOpenNextCycles(selectedHouseId);
    onCompleted(res);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={[styles.header, { borderBottomColor: colors.border }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <RotateCw size={18} color={colors.primary} />
              <Text style={[styles.title, { color: colors.text }]}>
                Mở kỳ mới cho cả nhà trọ
              </Text>
            </View>
            <TouchableOpacity onPress={onClose}>
              <X size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.body} contentContainerStyle={{ gap: 12, paddingBottom: 16 }}>
            <View style={[styles.summaryBox, { backgroundColor: '#EFF6FF', borderColor: '#BFDBFE' }]}>
              <Text style={{ color: '#1E40AF', fontWeight: '700', fontSize: 13 }}>
                Sẵn sàng mở kỳ mới: {preview.ready.length} phòng · Chưa đủ chỉ số: {preview.incomplete.length} phòng
              </Text>
              <Text style={{ color: '#1E3A8A', fontSize: 12, marginTop: 2 }}>
                Các phòng chưa chốt đủ điện/nước sẽ giữ nguyên ở kỳ hiện tại.
              </Text>
            </View>

            {preview.ready.length > 0 ? (
              <View style={{ gap: 6 }}>
                <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
                  PHÒNG ĐỦ CHỈ SỐ ({preview.ready.length})
                </Text>
                {preview.ready.map((item) => {
                  const carry = item.carriedBalance;
                  const carryText =
                    carry > 0
                      ? `Nợ cũ: ${formatVnd(carry)}`
                      : carry < 0
                        ? `Trả trước: ${formatVnd(Math.abs(carry))}`
                        : 'Đã thanh toán đủ';
                  return (
                    <View
                      key={item.room.id}
                      style={[styles.rowItem, { borderColor: colors.border, backgroundColor: colors.bg }]}
                    >
                      <CheckCircle2 size={16} color="#16A34A" />
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: colors.text, fontWeight: '700', fontSize: 14 }}>
                          {item.room.roomCode} · {item.room.tenantName}
                        </Text>
                        <Text
                          style={{
                            color: carry > 0 ? '#DC2626' : carry < 0 ? '#15803D' : colors.textSecondary,
                            fontSize: 12,
                          }}
                        >
                          {carryText}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            ) : null}

            {preview.incomplete.length > 0 ? (
              <View style={{ gap: 6 }}>
                <Text style={[styles.sectionLabel, { color: '#B45309' }]}>
                  GIỮ NGUYÊN KỲ HIỆN TẠI ({preview.incomplete.length})
                </Text>
                {preview.incomplete.map((item) => (
                  <View
                    key={item.room.id}
                    style={[styles.rowItem, { borderColor: '#FCD34D', backgroundColor: '#FFFBEB' }]}
                  >
                    <AlertCircle size={16} color="#D97706" />
                    <Text style={{ color: '#92400E', fontWeight: '600', fontSize: 13 }}>
                      {item.room.roomCode} · Chưa chốt đủ chỉ số điện/nước
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}
          </ScrollView>

          <View style={[styles.footer, { borderTopColor: colors.border }]}>
            <TouchableOpacity
              disabled={preview.ready.length === 0}
              onPress={() => void handleConfirm()}
              style={[
                styles.confirmBtn,
                {
                  backgroundColor: preview.ready.length > 0 ? colors.primary : colors.border,
                },
              ]}
            >
              <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 15 }}>
                Mở kỳ mới cho {preview.ready.length} phòng
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.45)', justifyContent: 'flex-end' },
  card: { maxHeight: '82%', borderTopLeftRadius: 18, borderTopRightRadius: 18, borderWidth: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
  },
  title: { fontSize: 16, fontWeight: '700' },
  body: { padding: 16 },
  summaryBox: { borderRadius: 10, borderWidth: 1, padding: 12 },
  sectionLabel: { fontSize: 11.5, fontWeight: '700', letterSpacing: 0.4 },
  rowItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
  },
  footer: { padding: 14, borderTopWidth: 1 },
  confirmBtn: { borderRadius: 10, paddingVertical: 13, alignItems: 'center' },
});
