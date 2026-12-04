import React, { useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { ChevronDown } from 'lucide-react-native';
import { useApp } from '@/context/AppContext';
import { findBankByBin } from '@/constants/banks';
import { BankPickerModal } from '@/components/pt/BankPickerModal';
import { buildVietQrImageUrl } from '@/utils/vietqr';

export default function ProfileBankScreen() {
  const { state, colors, updateAccount } = useApp();
  const router = useRouter();

  const [bankBin, setBankBin] = useState(state.account.bank.bankBin || '970436');
  const [accNum, setAccNum] = useState(state.account.bank.bankAccountNumber);
  const [accHolder, setAccHolder] = useState(state.account.bank.bankAccountName);
  const [showPicker, setShowPicker] = useState(false);

  const selectedBank = findBankByBin(bankBin);
  const previewQrUrl = buildVietQrImageUrl({
    bankBin,
    accountNumber: accNum,
    accountName: accHolder,
    amount: 3500000,
    addInfo: 'Tien phong P101 T12 2026',
  });

  const handleSave = async () => {
    await updateAccount({
      bank: {
        bankBin,
        bankAccountNumber: accNum.replace(/\s+/g, ''),
        bankAccountName: accHolder.trim().toUpperCase(),
      },
    });
    Alert.alert('Đã lưu', 'Đã lưu thông tin nhận tiền VietQR.');
    router.back();
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={{ color: colors.textSecondary, fontSize: 13.5, lineHeight: 20 }}>
        Khách quét mã sẽ chuyển thẳng vào tài khoản này. Mặc định áp dụng cho các nhà trọ (nhà có cài tài khoản ngân hàng riêng sẽ dùng mã riêng của nhà đó).
      </Text>

      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.label, { color: colors.textSecondary }]}>Ngân hàng nhận tiền</Text>
        <TouchableOpacity
          onPress={() => setShowPicker(true)}
          style={[styles.pickerBtn, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
        >
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.text, fontWeight: '700', fontSize: 15 }}>
              {selectedBank ? `${selectedBank.shortName} (${selectedBank.code})` : 'Chọn ngân hàng'}
            </Text>
            {selectedBank && (
              <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 2 }} numberOfLines={1}>
                {selectedBank.name}
              </Text>
            )}
          </View>
          <ChevronDown size={18} color={colors.textSecondary} />
        </TouchableOpacity>

        <Text style={[styles.label, { color: colors.textSecondary }]}>
          Số tài khoản (chỉ gồm chữ số, không dấu cách)
        </Text>
        <TextInput
          value={accNum}
          onChangeText={setAccNum}
          keyboardType="number-pad"
          placeholder="Nhập số tài khoản"
          placeholderTextColor={colors.textMuted}
          style={[styles.input, { color: colors.text, backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
        />

        <Text style={[styles.label, { color: colors.textSecondary }]}>
          Tên chủ tài khoản (nên viết giống ở ngân hàng)
        </Text>
        <TextInput
          value={accHolder}
          onChangeText={setAccHolder}
          autoCapitalize="characters"
          placeholder="NGUYEN VAN A"
          placeholderTextColor={colors.textMuted}
          style={[styles.input, { color: colors.text, backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
        />
      </View>

      {previewQrUrl && (
        <View style={[styles.previewCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={{ color: colors.text, fontWeight: '800', fontSize: 14 }}>
            Xem trước mã VietQR trên hoá đơn
          </Text>
          <Image source={{ uri: previewQrUrl }} style={styles.qrPreview} contentFit="contain" />
        </View>
      )}

      <TouchableOpacity onPress={handleSave} style={[styles.saveBtn, { backgroundColor: colors.primary }]}>
        <Text style={{ color: '#FFF', fontWeight: '800', fontSize: 16 }}>
          Lưu thông tin nhận tiền
        </Text>
      </TouchableOpacity>

      <BankPickerModal
        visible={showPicker}
        selectedBin={bankBin}
        onSelect={(b) => setBankBin(b.bin)}
        onClose={() => setShowPicker(false)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 14, paddingBottom: 48 },
  card: { borderRadius: 16, borderWidth: 1, padding: 16, gap: 10 },
  label: { fontSize: 13, fontWeight: '600', marginTop: 4 },
  pickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    gap: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 15,
  },
  previewCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    alignItems: 'center',
    gap: 10,
  },
  qrPreview: { width: 200, height: 220, backgroundColor: '#FFF', borderRadius: 10 },
  saveBtn: { paddingVertical: 15, borderRadius: 12, alignItems: 'center' },
});
