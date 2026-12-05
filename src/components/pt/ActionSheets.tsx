import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { X } from 'lucide-react-native';
import { Room, RoomCycle } from '@/types/models';
import { CONTROL, TYPE } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import {
  buildCycleDatesForMonth,
  formatVnd,
  getNextYearMonth,
  parseVietnameseMoneyInput,
} from '@/utils/format';

/* -------------------- 0. ConfirmSheetModal (D3) -------------------- */
export function ConfirmSheetModal({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel = 'Huỷ',
  tone = 'brand',
  onConfirm,
  onClose,
}: {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: 'brand' | 'danger' | 'success';
  onConfirm: () => void | Promise<void>;
  onClose: () => void;
}) {
  const { colors } = useApp();
  const [submitting, setSubmitting] = useState(false);

  const confirmBg =
    tone === 'danger' ? colors.danger : tone === 'success' ? colors.success : colors.brand;
  const confirmText = tone === 'brand' ? colors.onBrand : colors.primaryText;

  const handlePress = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      await onConfirm();
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={[styles.backdrop, { backgroundColor: colors.overlay }]}>
        <View style={[styles.sheet, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.sheetHeader}>
            <Text style={[styles.sheetTitle, { color: colors.text, flex: 1 }]}>{title}</Text>
            <TouchableOpacity
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Đóng"
              style={styles.iconTouch}
            >
              <X size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>
          <Text style={{ color: colors.textSecondary, fontSize: TYPE.body, lineHeight: 22 }}>
            {message}
          </Text>
          <View style={styles.btnRow}>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.secondaryBtn,
                { borderColor: colors.border, opacity: pressed ? 0.8 : 1 },
              ]}
            >
              <Text style={[styles.secondaryBtnText, { color: colors.textSecondary }]}>
                {cancelLabel}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => void handlePress()}
              disabled={submitting}
              accessibilityRole="button"
              accessibilityState={{ disabled: submitting }}
              style={({ pressed }) => [
                styles.primaryBtn,
                { backgroundColor: confirmBg, opacity: submitting ? 0.65 : pressed ? 0.88 : 1 },
              ]}
            >
              <Text style={[styles.primaryBtnText, { color: confirmText }]}>
                {submitting ? 'Đang xử lý...' : confirmLabel}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

/* -------------------- 1. PartialPaymentModal -------------------- */
export function PartialPaymentModal({
  visible,
  room,
  cycle,
  onClose,
}: {
  visible: boolean;
  room: Room | null;
  cycle: RoomCycle | null;
  onClose: () => void;
}) {
  const { colors, recordPartialPayment } = useApp();
  const [amountStr, setAmountStr] = useState('');
  const [error, setError] = useState('');
  const [prevVisible, setPrevVisible] = useState(visible);

  const remaining = cycle ? Math.max(0, cycle.totalAmount - cycle.paidAmount) : 0;

  if (visible !== prevVisible) {
    setPrevVisible(visible);
    if (visible) {
      setAmountStr('');
      setError('');
    }
  }

  if (!room || !cycle) return null;

  const handleSave = async () => {
    const val = parseVietnameseMoneyInput(amountStr);
    const res = await recordPartialPayment(cycle.id, val);
    if (!res.ok) {
      setError(res.error || 'Số tiền không hợp lệ.');
      return;
    }
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={[styles.sheet, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.sheetHeader}>
            <Text style={[styles.sheetTitle, { color: colors.text }]}>
              Đóng 1 phần · {room.roomCode}
            </Text>
            <TouchableOpacity onPress={onClose}>
              <X size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <Text style={[styles.subText, { color: colors.textSecondary }]}>
            Nhập số tiền vừa nhận cho phòng {room.roomCode}. Còn phải thu hiện tại:{' '}
            <Text style={{ fontWeight: '700', color: colors.warning }}>{formatVnd(remaining)}</Text>
          </Text>

          <TextInput
            value={amountStr}
            onChangeText={(t) => {
              setAmountStr(t);
              setError('');
            }}
            keyboardType="number-pad"
            placeholder="Ví dụ: 1500000"
            placeholderTextColor={colors.textMuted}
            style={[
              styles.input,
              {
                color: colors.text,
                backgroundColor: colors.surfaceSecondary,
                borderColor: colors.border,
              },
            ]}
          />
          {Boolean(error) && <Text style={[styles.errText, { color: colors.danger }]}>{error}</Text>}

          <View style={styles.btnRow}>
            <TouchableOpacity
              onPress={onClose}
              style={[styles.secondaryBtn, { borderColor: colors.border }]}
            >
              <Text style={[styles.secondaryBtnText, { color: colors.textSecondary }]}>Huỷ</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleSave}
              style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
            >
              <Text style={[styles.primaryBtnText, { color: colors.primaryText }]}>
                Ghi nhận đã thu
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

/* -------------------- 2. CycleOpenModal -------------------- */
export function CycleOpenModal({
  visible,
  room,
  cycle,
  onClose,
}: {
  visible: boolean;
  room: Room | null;
  cycle: RoomCycle | null;
  onClose: () => void;
}) {
  const { colors, openNextRoomCycle } = useApp();
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [error, setError] = useState('');
  const [prevOpenKey, setPrevOpenKey] = useState('');

  const openKey = visible && room && cycle ? `${room.id}:${cycle.id}` : '';
  if (openKey !== prevOpenKey) {
    setPrevOpenKey(openKey);
    if (visible && room && cycle) {
      const nextYm = getNextYearMonth(cycle.cycleMonth);
      const nextDates = buildCycleDatesForMonth(nextYm.year, nextYm.month, room.collectDay);
      setStartDate(nextDates.startDate);
      setEndDate(nextDates.endDate);
      setDueDate(nextDates.dueDate);
      setError('');
    }
  }

  if (!room || !cycle) return null;

  const unpaidDebt = Math.max(0, cycle.totalAmount - cycle.paidAmount);

  const handleConfirm = async () => {
    if (endDate < startDate) {
      setError('Ngày kết thúc phải bằng hoặc sau ngày bắt đầu.');
      return;
    }
    const res = await openNextRoomCycle(room.id, { startDate, endDate, dueDate });
    if (!res.ok) {
      setError(res.error || 'Không mở được kỳ tiếp.');
      return;
    }
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={[styles.sheet, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.sheetHeader}>
            <Text style={[styles.sheetTitle, { color: colors.text }]}>
              Mở kỳ tiếp cho {room.roomCode}
            </Text>
            <TouchableOpacity onPress={onClose}>
              <X size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <Text style={[styles.subText, { color: colors.textSecondary }]}>
            {unpaidDebt > 0
              ? `Kỳ hiện tại sẽ đóng. Chỉ số cuối thành mốc mới. Còn ${formatVnd(
                  unpaidDebt
                )} chưa thu sẽ chuyển thành Nợ kỳ trước trên hoá đơn sau.`
              : 'Kỳ hiện tại sẽ đóng. Chỉ số cuối thành mốc đầu kỳ mới.'}
          </Text>

          <View style={{ gap: 10, marginTop: 8 }}>
            <View>
              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                Ngày bắt đầu (YYYY-MM-DD)
              </Text>
              <TextInput
                value={startDate}
                onChangeText={setStartDate}
                style={[
                  styles.input,
                  {
                    color: colors.text,
                    backgroundColor: colors.surfaceSecondary,
                    borderColor: colors.border,
                  },
                ]}
              />
            </View>
            <View>
              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                Ngày kết thúc (YYYY-MM-DD)
              </Text>
              <TextInput
                value={endDate}
                onChangeText={setEndDate}
                style={[
                  styles.input,
                  {
                    color: colors.text,
                    backgroundColor: colors.surfaceSecondary,
                    borderColor: colors.border,
                  },
                ]}
              />
            </View>
            <View>
              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                Hạn thu tiền (YYYY-MM-DD)
              </Text>
              <TextInput
                value={dueDate}
                onChangeText={setDueDate}
                style={[
                  styles.input,
                  {
                    color: colors.text,
                    backgroundColor: colors.surfaceSecondary,
                    borderColor: colors.border,
                  },
                ]}
              />
            </View>
          </View>

          {Boolean(error) && <Text style={[styles.errText, { color: colors.danger }]}>{error}</Text>}

          <View style={styles.btnRow}>
            <TouchableOpacity
              onPress={onClose}
              style={[styles.secondaryBtn, { borderColor: colors.border }]}
            >
              <Text style={[styles.secondaryBtnText, { color: colors.textSecondary }]}>Huỷ</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleConfirm}
              style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
            >
              <Text style={[styles.primaryBtnText, { color: colors.primaryText }]}>
                Mở kỳ tiếp theo
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

/* -------------------- 3. VacateRoomModal -------------------- */
export function VacateRoomModal({
  visible,
  room,
  cycle,
  onClose,
  onVacated,
}: {
  visible: boolean;
  room: Room | null;
  cycle: RoomCycle | undefined;
  onClose: () => void;
  onVacated?: () => void;
}) {
  const { colors, vacateRoom } = useApp();
  const [returnDeposit, setReturnDeposit] = useState(true);
  const [deductDebt, setDeductDebt] = useState(true);

  if (!room) return null;
  const unpaid = cycle ? Math.max(0, cycle.totalAmount - cycle.paidAmount) : 0;

  const handleConfirm = async () => {
    await vacateRoom(room.id, {
      returnDeposit,
      deductDebtFromDeposit: deductDebt,
    });
    onClose();
    onVacated?.();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={[styles.sheet, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.sheetHeader}>
            <Text style={[styles.sheetTitle, { color: colors.text }]}>
              Trả phòng {room.roomCode}?
            </Text>
            <TouchableOpacity onPress={onClose}>
              <X size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <Text style={[styles.subText, { color: colors.textSecondary }]}>
            {room.tenantName || 'Khách thuê'} sẽ không còn là khách của {room.roomCode}. Kỳ hiện tại
            được đóng và phòng chuyển sang trạng thái Trống.
          </Text>

          <View
            style={[
              styles.switchRow,
              { backgroundColor: colors.surfaceSecondary, borderColor: colors.border },
            ]}
          >
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.text, fontWeight: '600', fontSize: 14 }}>
                Đã hoàn tiền cọc ({formatVnd(room.deposit)})
              </Text>
              <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                Ghi nhận trạng thái hoàn cọc cho khách
              </Text>
            </View>
            <Switch value={returnDeposit} onValueChange={setReturnDeposit} />
          </View>

          {unpaid > 0 && (
            <View
              style={[
                styles.switchRow,
                { backgroundColor: colors.warningSoft, borderColor: colors.warning },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.text, fontWeight: '600', fontSize: 14 }}>
                  Đã xử lý khoản còn thiếu ({formatVnd(unpaid)})
                </Text>
                <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
                  Trừ vào tiền cọc hoặc đã thu khi bàn giao
                </Text>
              </View>
              <Switch value={deductDebt} onValueChange={setDeductDebt} />
            </View>
          )}

          <View style={styles.btnRow}>
            <TouchableOpacity
              onPress={onClose}
              style={[styles.secondaryBtn, { borderColor: colors.border }]}
            >
              <Text style={[styles.secondaryBtnText, { color: colors.textSecondary }]}>Huỷ</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleConfirm}
              style={[styles.primaryBtn, { backgroundColor: colors.danger }]}
            >
              <Text style={[styles.primaryBtnText, { color: '#FFFFFF' }]}>Xác nhận trả phòng</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  iconTouch: {
    minWidth: CONTROL.minTouch,
    minHeight: CONTROL.minTouch,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  sheet: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 20,
    gap: 12,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sheetTitle: { fontSize: 18, fontWeight: '800' },
  subText: { fontSize: 14, lineHeight: 20 },
  fieldLabel: { fontSize: 12, fontWeight: '600', marginBottom: 4 },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 15,
  },
  errText: { fontSize: 13, fontWeight: '600' },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  btnRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
  },
  secondaryBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  secondaryBtnText: { fontSize: 14, fontWeight: '700' },
  primaryBtn: {
    flex: 1.4,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  primaryBtnText: { fontSize: 14, fontWeight: '700' },
});
