import React, { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronDown } from 'lucide-react-native';
import { useApp } from '@/context/AppContext';
import { findBankByBin } from '@/constants/banks';
import { BankPickerModal } from '@/components/pt/BankPickerModal';

export default function NewHouseScreen() {
  const { colors, addHouse } = useApp();
  const router = useRouter();

  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [useCustomBank, setUseCustomBank] = useState(false);
  const [bankBin, setBankBin] = useState('970436');
  const [bankAcc, setBankAcc] = useState('');
  const [bankHolder, setBankHolder] = useState('');
  const [showBankPicker, setShowBankPicker] = useState(false);
  const [error, setError] = useState('');

  const selectedBank = findBankByBin(bankBin);

  const handleSave = async () => {
    const res = await addHouse({
      name,
      address,
      useCustomBank,
      bankOverride: {
        bankBin,
        bankAccountNumber: bankAcc.trim(),
        bankAccountName: bankHolder.trim().toUpperCase(),
      },
    });
    if (!res.ok) {
      setError(res.error || 'Nhập tên nhà trọ.');
      return;
    }
    router.back();
  };

  return (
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
          placeholder="VD: Nhà trọ Hẻm 12"
          placeholderTextColor={colors.textMuted}
          style={[styles.input, { color: colors.text, backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
        />

        <Text style={[styles.label, { color: colors.textSecondary }]}>Địa chỉ (không bắt buộc)</Text>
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
              Dùng tài khoản ngân hàng riêng cho nhà này
            </Text>
            <Text style={{ color: colors.textMuted, fontSize: 12.5, marginTop: 2 }}>
              Mặc định dùng STK chung của tài khoản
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
        <Text style={{ color: '#FFF', fontWeight: '800', fontSize: 16 }}>Tạo nhà trọ</Text>
      </TouchableOpacity>

      <BankPickerModal
        visible={showBankPicker}
        selectedBin={bankBin}
        onSelect={(b) => setBankBin(b.bin)}
        onClose={() => setShowBankPicker(false)}
      />
    </ScrollView>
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
});
