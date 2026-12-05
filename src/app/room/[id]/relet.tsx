import React, { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Minus, Plus } from 'lucide-react-native';
import { useApp } from '@/context/AppContext';
import { parseNumericInput, parseVietnameseMoneyInput } from '@/utils/format';

export default function ReletRoomScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, colors, reletRoom } = useApp();
  const router = useRouter();

  const room = state.rooms.find((r) => r.id === id);

  const [tenantName, setTenantName] = useState('');
  const [tenantPhone, setTenantPhone] = useState('');
  const [residentsCount, setResidentsCount] = useState(2);
  const [rentStr, setRentStr] = useState(String(room?.rent ?? 3000000));
  const [depositStr, setDepositStr] = useState(String(room?.rent ?? 3000000));
  const [contractUntil, setContractUntil] = useState('');
  const [prevElecStr, setPrevElecStr] = useState(String(room?.prevElectric ?? 0));
  const [prevWaterStr, setPrevWaterStr] = useState(String(room?.prevWater ?? 0));
  const [error, setError] = useState('');

  if (!room) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: colors.textMuted }}>Không tìm thấy phòng.</Text>
      </View>
    );
  }

  const handleSave = async () => {
    const res = await reletRoom(room.id, {
      tenantName,
      tenantPhone,
      residentsCount,
      contractUntil: contractUntil.trim() || null,
      deposit: parseVietnameseMoneyInput(depositStr),
      rent: parseVietnameseMoneyInput(rentStr),
      prevElectric: parseNumericInput(prevElecStr),
      prevWater: parseNumericInput(prevWaterStr),
    });
    if (!res.ok) {
      setError(res.error || 'Không cho thuê phòng được — kiểm tra thông tin rồi thử lại.');
      return;
    }
    router.back();
  };

  return (
    <>
      <Stack.Screen options={{ title: `Cho thuê phòng ${room.roomCode}` }} />
      <ScrollView
        style={{ flex: 1, backgroundColor: colors.bg }}
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[styles.hintBox, { backgroundColor: colors.primarySoft, borderColor: colors.primary }]}>
          <Text style={{ color: colors.text, fontSize: 13, lineHeight: 19 }}>
            Tên phòng và tầng được giữ nguyên. Chỉ số kỳ trước đã lấy từ lần chốt cuối; hãy sửa nếu đồng hồ đã thay hoặc có chỉ số bàn giao mới.
          </Text>
        </View>

        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Tên người thuê mới *</Text>
          <TextInput
            value={tenantName}
            onChangeText={setTenantName}
            placeholder="VD: chị Linh / anh Khoa"
            placeholderTextColor={colors.textMuted}
            style={[styles.input, { color: colors.text, backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
          />

          <Text style={[styles.label, { color: colors.textSecondary }]}>SĐT Zalo khách</Text>
          <TextInput
            value={tenantPhone}
            onChangeText={setTenantPhone}
            keyboardType="phone-pad"
            placeholder="0901234567"
            placeholderTextColor={colors.textMuted}
            style={[styles.input, { color: colors.text, backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
          />

          <View style={styles.betweenRow}>
            <Text style={{ color: colors.text, fontWeight: '600', fontSize: 14 }}>Số người ở</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <TouchableOpacity
                onPress={() => setResidentsCount((c) => Math.max(1, c - 1))}
                style={[styles.stepBtn, { borderColor: colors.border, backgroundColor: colors.surfaceSecondary }]}
              >
                <Minus size={16} color={colors.text} />
              </TouchableOpacity>
              <Text style={{ color: colors.text, fontSize: 16, fontWeight: '800' }}>
                {residentsCount}
              </Text>
              <TouchableOpacity
                onPress={() => setResidentsCount((c) => c + 1)}
                style={[styles.stepBtn, { borderColor: colors.border, backgroundColor: colors.surfaceSecondary }]}
              >
                <Plus size={16} color={colors.text} />
              </TouchableOpacity>
            </View>
          </View>

          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Tiền phòng / tháng (đ)</Text>
              <TextInput
                value={rentStr}
                onChangeText={setRentStr}
                keyboardType="number-pad"
                style={[styles.input, { color: colors.text, backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Tiền cọc (đ)</Text>
              <TextInput
                value={depositStr}
                onChangeText={setDepositStr}
                keyboardType="number-pad"
                style={[styles.input, { color: colors.text, backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
              />
            </View>
          </View>

          <Text style={[styles.label, { color: colors.textSecondary }]}>Hạn hợp đồng (YYYY-MM-DD)</Text>
          <TextInput
            value={contractUntil}
            onChangeText={setContractUntil}
            placeholder="2027-12-31"
            placeholderTextColor={colors.textMuted}
            style={[styles.input, { color: colors.text, backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
          />

          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Chỉ số điện bàn giao</Text>
              <TextInput
                value={prevElecStr}
                onChangeText={setPrevElecStr}
                keyboardType="number-pad"
                style={[styles.input, { color: colors.text, backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Chỉ số nước bàn giao</Text>
              <TextInput
                value={prevWaterStr}
                onChangeText={setPrevWaterStr}
                keyboardType="number-pad"
                style={[styles.input, { color: colors.text, backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
              />
            </View>
          </View>
        </View>

        {Boolean(error) && (
          <Text style={{ color: colors.danger, fontWeight: '700', fontSize: 14 }}>{error}</Text>
        )}

        <TouchableOpacity
          onPress={handleSave}
          style={[styles.saveBtn, { backgroundColor: colors.primary }]}
        >
          <Text style={{ color: '#FFF', fontWeight: '800', fontSize: 16 }}>
            Bắt đầu kỳ thuê mới
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 14, paddingBottom: 48 },
  hintBox: { padding: 14, borderRadius: 12, borderWidth: 1 },
  card: { borderRadius: 16, borderWidth: 1, padding: 16, gap: 10 },
  label: { fontSize: 12.5, fontWeight: '600', marginTop: 2 },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15 },
  betweenRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 4 },
  stepBtn: { width: 34, height: 34, borderRadius: 8, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  saveBtn: { paddingVertical: 15, borderRadius: 12, alignItems: 'center' },
});
