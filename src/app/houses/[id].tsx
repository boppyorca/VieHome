import React, { useState } from 'react';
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
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Archive, ChevronDown } from 'lucide-react-native';
import { useApp } from '@/context/AppContext';
import { findBankByBin } from '@/constants/banks';
import { BankPickerModal } from '@/components/pt/BankPickerModal';

export default function HouseDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, colors, updateHouse, archiveHouse } = useApp();
  const router = useRouter();

  const house = state.houses.find((h) => h.id === id);

  const [name, setName] = useState(house?.name ?? '');
  const [address, setAddress] = useState(house?.address ?? '');
  const [useCustomBank, setUseCustomBank] = useState(house?.useCustomBank ?? false);
  const [bankBin, setBankBin] = useState(house?.bankOverride.bankBin || '970436');
  const [bankAcc, setBankAcc] = useState(house?.bankOverride.bankAccountNumber ?? '');
  const [bankHolder, setBankHolder] = useState(house?.bankOverride.bankAccountName ?? '');
  const [showBankPicker, setShowBankPicker] = useState(false);
  const [error, setError] = useState('');

  if (!house) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: colors.textMuted }}>Không tìm thấy nhà trọ.</Text>
      </View>
    );
  }

  const selectedBank = findBankByBin(bankBin);

  const handleSave = async () => {
    const res = await updateHouse(house.id, {
      name: name.trim(),
      address: address.trim(),
      useCustomBank,
      bankOverride: {
        bankBin,
        bankAccountNumber: bankAcc.trim(),
        bankAccountName: bankHolder.trim().toUpperCase(),
      },
    });
    if (!res.ok) {
      setError(res.error || 'Dữ liệu không hợp lệ.');
      return;
    }
    Alert.alert('Đã lưu', 'Đã cập nhật thông tin nhà trọ.');
    router.back();
  };

  const handleArchive = async () => {
    const res = await archiveHouse(house.id);
    if (!res.ok) {
      Alert.alert('Không thể lưu trữ', res.error);
      return;
    }
    router.back();
  };

  return (
    <>
      <Stack.Screen options={{ title: house.name }} />
      <ScrollView
        style={{ flex: 1, backgroundColor: colors.bg }}
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Tên nhà / dãy trọ *</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            style={[styles.input, { color: colors.text, backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
          />

          <Text style={[styles.label, { color: colors.textSecondary }]}>Địa chỉ</Text>
          <TextInput
            value={address}
            onChangeText={setAddress}
            placeholder="Số nhà, đường, phường…"
            placeholderTextColor={colors.textMuted}
            style={[styles.input, { color: colors.text, backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
          />
        </View>

        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.betweenRow}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.text, fontWeight: '700', fontSize: 15 }}>
                Tài khoản ngân hàng riêng cho nhà này
              </Text>
              <Text style={{ color: colors.textMuted, fontSize: 12.5, marginTop: 2 }}>
                Ghi đè mã VietQR mặc định của tài khoản
              </Text>
            </View>
            <Switch value={useCustomBank} onValueChange={setUseCustomBank} />
          </View>

          {useCustomBank && (
            <View style={{ gap: 10, marginTop: 6 }}>
              <TouchableOpacity
                onPress={() => setShowBankPicker(true)}
                style={[styles.pickerBtn, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
              >
                <Text style={{ color: colors.text, fontWeight: '600' }}>
                  {selectedBank ? `${selectedBank.shortName} (${selectedBank.code})` : 'Chọn ngân hàng'}
                </Text>
                <ChevronDown size={18} color={colors.textSecondary} />
              </TouchableOpacity>
              <TextInput
                value={bankAcc}
                onChangeText={setBankAcc}
                keyboardType="number-pad"
                placeholder="Số tài khoản nhận tiền"
                placeholderTextColor={colors.textMuted}
                style={[styles.input, { color: colors.text, backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
              />
              <TextInput
                value={bankHolder}
                onChangeText={setBankHolder}
                autoCapitalize="characters"
                placeholder="TÊN CHỦ TÀI KHOẢN"
                placeholderTextColor={colors.textMuted}
                style={[styles.input, { color: colors.text, backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
              />
            </View>
          )}
        </View>

        {Boolean(error) && <Text style={{ color: colors.danger, fontWeight: '700' }}>{error}</Text>}

        <TouchableOpacity onPress={handleSave} style={[styles.saveBtn, { backgroundColor: colors.primary }]}>
          <Text style={{ color: '#FFF', fontWeight: '800', fontSize: 16 }}>Lưu thay đổi</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handleArchive}
          style={[styles.archiveBtn, { borderColor: colors.border, backgroundColor: colors.surface }]}
        >
          <Archive size={16} color={colors.warning} />
          <Text style={{ color: colors.warning, fontWeight: '700', fontSize: 14 }}>
            Lưu trữ nhà trọ này
          </Text>
        </TouchableOpacity>

        <BankPickerModal
          visible={showBankPicker}
          selectedBin={bankBin}
          onSelect={(b) => setBankBin(b.bin)}
          onClose={() => setShowBankPicker(false)}
        />
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 14, paddingBottom: 48 },
  card: { borderRadius: 16, borderWidth: 1, padding: 16, gap: 10 },
  label: { fontSize: 13, fontWeight: '600' },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 11, fontSize: 15 },
  betweenRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  pickerBtn: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12 },
  saveBtn: { paddingVertical: 15, borderRadius: 12, alignItems: 'center' },
  archiveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 12,
    borderWidth: 1,
  },
});
