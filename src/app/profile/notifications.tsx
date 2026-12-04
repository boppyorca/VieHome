import React, { useMemo, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { BellRing } from 'lucide-react-native';
import { useApp } from '@/context/AppContext';
import { buildUpcomingReminders } from '@/utils/notifications';

export default function ProfileNotificationsScreen() {
  const { state, colors, updateAccount } = useApp();
  const notif = state.account.notifications;

  const [hourStr, setHourStr] = useState(String(notif.hour));
  const [minStr, setMinStr] = useState(String(notif.minute).padStart(2, '0'));

  const upcoming = useMemo(
    () => buildUpcomingReminders(state.account, state.rooms, state.cycles),
    [state.account, state.cycles, state.rooms]
  );

  const saveTime = async () => {
    const h = Math.min(23, Math.max(0, parseInt(hourStr, 10) || 9));
    const m = Math.min(59, Math.max(0, parseInt(minStr, 10) || 0));
    setHourStr(String(h));
    setMinStr(String(m).padStart(2, '0'));
    await updateAccount({
      notifications: {
        ...notif,
        hour: h,
        minute: m,
      },
    });
    Alert.alert('Đã lưu', `Giờ nhắc lịch đã cập nhật thành ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}.`);
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={styles.container}>
      <Text style={{ color: colors.textSecondary, fontSize: 13.5, lineHeight: 20 }}>
        Tự động nhắc trên điện thoại khi phòng đến ngày chốt số, thu tiền hoặc sắp hết hợp đồng. Các phòng có cùng hạn trong ngày được gộp chung vào một thông báo.
      </Text>

      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.betweenRow}>
          <Text style={{ color: colors.text, fontWeight: '800', fontSize: 15 }}>
            Nhận thông báo nhắc lịch
          </Text>
          <Switch
            value={notif.enabled}
            onValueChange={(v) =>
              updateAccount({ notifications: { ...notif, enabled: v } })
            }
          />
        </View>

        {notif.enabled && (
          <>
            <View style={[styles.divider, { backgroundColor: colors.border }]} />

            <View style={styles.betweenRow}>
              <Text style={{ color: colors.text, fontWeight: '600', fontSize: 14 }}>
                Giờ nhắc trong ngày
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <TextInput
                  value={hourStr}
                  onChangeText={setHourStr}
                  keyboardType="number-pad"
                  maxLength={2}
                  style={[styles.timeInput, { color: colors.text, backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
                />
                <Text style={{ color: colors.text, fontWeight: '800' }}>:</Text>
                <TextInput
                  value={minStr}
                  onChangeText={setMinStr}
                  keyboardType="number-pad"
                  maxLength={2}
                  style={[styles.timeInput, { color: colors.text, backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
                />
                <TouchableOpacity
                  onPress={saveTime}
                  style={[styles.applyBtn, { backgroundColor: colors.primary }]}
                >
                  <Text style={{ color: '#FFF', fontSize: 12.5, fontWeight: '700' }}>Lưu giờ</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={[styles.divider, { backgroundColor: colors.border }]} />

            <ToggleItem
              title="Đến ngày chốt chỉ số điện nước"
              desc="Nhắc vào ngày ghi chỉ số của phòng khi chưa chốt đủ điện nước."
              value={notif.meterReminder}
              onChange={(v) =>
                updateAccount({ notifications: { ...notif, meterReminder: v } })
              }
            />

            <ToggleItem
              title="Đến hạn thu tiền phòng"
              desc="Nhắc vào ngày thu tiền của phòng khi khách chưa đóng đủ."
              value={notif.collectReminder}
              onChange={(v) =>
                updateAccount({ notifications: { ...notif, collectReminder: v } })
              }
            />

            <ToggleItem
              title="Nhắc hạn hợp đồng thuê phòng"
              desc="Nhắc trước 30 ngày, 7 ngày và đúng ngày hết hạn hợp đồng."
              value={notif.contractReminder}
              onChange={(v) =>
                updateAccount({ notifications: { ...notif, contractReminder: v } })
              }
            />
          </>
        )}
      </View>

      {/* Upcoming preview */}
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <BellRing size={17} color={colors.primary} />
          <Text style={{ color: colors.text, fontWeight: '800', fontSize: 15 }}>
            Lịch nhắc sắp tới ({upcoming.length})
          </Text>
        </View>

        {upcoming.length === 0 ? (
          <Text style={{ color: colors.textMuted, fontSize: 13.5 }}>
            Chưa có lịch nhắc sắp tới nào (hoặc các phòng đã hoàn tất kỳ này).
          </Text>
        ) : (
          upcoming.map((u) => (
            <View
              key={u.id}
              style={[styles.previewRow, { backgroundColor: colors.surfaceSecondary }]}
            >
              <Text style={{ color: colors.text, fontWeight: '700', fontSize: 13.5 }}>
                {u.title}
              </Text>
              <Text style={{ color: colors.textSecondary, fontSize: 13 }}>{u.body}</Text>
              <Text style={{ color: colors.primary, fontSize: 11.5, fontWeight: '700' }}>
                {u.dateLabel}
              </Text>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

function ToggleItem({
  title,
  desc,
  value,
  onChange,
}: {
  title: string;
  desc: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  const { colors } = useApp();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={{ flex: 1 }}>
        <Text style={{ color: colors.text, fontWeight: '700', fontSize: 14 }}>{title}</Text>
        <Text style={{ color: colors.textMuted, fontSize: 12.5, marginTop: 2 }}>{desc}</Text>
      </View>
      <Switch value={value} onValueChange={onChange} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 14, paddingBottom: 48 },
  card: { borderRadius: 16, borderWidth: 1, padding: 16, gap: 12 },
  betweenRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  divider: { height: 1 },
  timeInput: {
    width: 46,
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 6,
    textAlign: 'center',
    fontSize: 15,
    fontWeight: '700',
  },
  applyBtn: { paddingHorizontal: 10, paddingVertical: 8, borderRadius: 8 },
  previewRow: { padding: 12, borderRadius: 10, gap: 3 },
});
