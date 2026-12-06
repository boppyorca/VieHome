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
import * as Clipboard from 'expo-clipboard';
import { useRouter } from 'expo-router';
import { ChevronDown, Copy, Webhook } from 'lucide-react-native';
import { CONTROL, RADIUS, TYPE, WEIGHT } from '@/constants/theme';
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
  const supabaseBaseUrl = (process.env.EXPO_PUBLIC_SUPABASE_URL ?? '').replace(/\/+$/, '');
  const sepayWebhookUrl = supabaseBaseUrl ? `${supabaseBaseUrl}/functions/v1/sepay-webhook` : '';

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

      {sepayWebhookUrl ? (
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Webhook size={18} color={colors.brandAccent} />
            <Text style={{ color: colors.text, fontWeight: WEIGHT.bold, fontSize: TYPE.body }}>
              Tự động đối soát SePay Webhook
            </Text>
          </View>
          <Text style={{ color: colors.textSecondary, fontSize: TYPE.footnote, lineHeight: 19 }}>
            Dán đường dẫn này vào mục Tích hợp Webhooks trên my.sepay.vn (chọn kiểu xác thực API Key).
          </Text>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              backgroundColor: colors.inputBg,
              borderColor: colors.border,
              borderWidth: 1,
              borderRadius: RADIUS.md,
              paddingHorizontal: 12,
              paddingVertical: 10,
            }}
          >
            <Text
              style={{ flex: 1, fontSize: TYPE.caption, color: colors.text }}
              numberOfLines={1}
            >
              {sepayWebhookUrl}
            </Text>
            <TouchableOpacity
              onPress={() => {
                void Clipboard.setStringAsync(sepayWebhookUrl);
                Alert.alert('Đã sao chép', 'Đã copy Webhook URL để dán vào SePay.');
              }}
              accessibilityRole="button"
              accessibilityLabel="Sao chép Webhook URL"
              style={{
                minWidth: CONTROL.minTouch,
                minHeight: CONTROL.minTouch,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Copy size={16} color={colors.brandAccent} />
            </TouchableOpacity>
          </View>
        </View>
      ) : null}

      <TouchableOpacity
        onPress={handleSave}
        accessibilityRole="button"
        style={[styles.saveBtn, { backgroundColor: colors.brand }]}
      >
        <Text style={{ color: colors.onBrand, fontWeight: WEIGHT.heavy, fontSize: TYPE.headline }}>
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
  saveBtn: {
    height: CONTROL.button,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
