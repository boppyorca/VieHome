import React, { useState } from 'react';
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Building2, ChevronDown, Sparkles, Zap } from 'lucide-react-native';
import { useApp } from '@/context/AppContext';
import { findBankByBin } from '@/constants/banks';
import { BankPickerModal } from '@/components/pt/BankPickerModal';
import { parseNumericInput } from '@/utils/format';

export default function SetupScreen() {
  const { state, colors, updateAccount, completeSetup } = useApp();
  const router = useRouter();

  const [step, setStep] = useState<1 | 2>(1);
  const [bankBin, setBankBin] = useState(state.account.bank.bankBin || '970436');
  const [bankAcc, setBankAcc] = useState(state.account.bank.bankAccountNumber);
  const [bankHolder, setBankHolder] = useState(state.account.bank.bankAccountName);
  const [showBankModal, setShowBankModal] = useState(false);

  const [elecRate, setElecRate] = useState(String(state.account.electricRate || 3500));
  const [waterRate, setWaterRate] = useState(String(state.account.waterRate || 18000));
  const [houseName, setHouseName] = useState('Nhà trọ Hẻm 12');

  const selectedBank = findBankByBin(bankBin);

  const handleNextStep = async () => {
    await updateAccount({
      bank: {
        bankBin,
        bankAccountNumber: bankAcc.trim(),
        bankAccountName: bankHolder.trim().toUpperCase(),
      },
      electricRate: parseNumericInput(elecRate) || 3500,
      waterRate: parseNumericInput(waterRate) || 18000,
    });
    setStep(2);
  };

  const handleFinish = async (useDemo: boolean) => {
    await completeSetup({ useDemo, firstHouseName: houseName });
    router.replace('/(tabs)/rooms');
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.hero}>
          <View style={[styles.logoCircle, { backgroundColor: colors.primary }]}>
            <Building2 size={28} color="#FFFFFF" />
          </View>
          <Text style={[styles.heroTitle, { color: colors.text }]}>Chào mừng đến Phiếu Trọ!</Text>
          <Text style={[styles.heroSub, { color: colors.textSecondary }]}>
            Quản lý phòng trọ: chốt số điện nước, xuất hoá đơn có VietQR, gửi Zalo, theo dõi thu tiền.
          </Text>
        </View>

        {step === 1 ? (
          <>
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>
                1. Tài khoản nhận tiền (VietQR)
              </Text>
              <Text style={[styles.cardHint, { color: colors.textMuted }]}>
                Khách quét mã trên hoá đơn sẽ chuyển thẳng vào tài khoản này (có thể cài sau).
              </Text>

              <TouchableOpacity
                onPress={() => setShowBankModal(true)}
                style={[styles.pickerBtn, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
              >
                <Text style={{ color: colors.text, fontWeight: '600', fontSize: 15 }}>
                  {selectedBank ? `${selectedBank.shortName} — ${selectedBank.code}` : 'Chọn ngân hàng'}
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
                placeholder="TÊN CHỦ TÀI KHOẢN (KHÔNG DẤU)"
                placeholderTextColor={colors.textMuted}
                style={[styles.input, { color: colors.text, backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
              />
            </View>

            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Zap size={18} color={colors.primary} />
                <Text style={[styles.cardTitle, { color: colors.text }]}>
                  2. Giá điện & nước mặc định
                </Text>
              </View>
              <Text style={[styles.cardHint, { color: colors.textMuted }]}>
                Có thể đổi sang bậc thang EVN 5/6 bậc, bậc thang TP.HCM/Hà Nội hoặc nước khoán bất cứ lúc nào.
              </Text>

              <View style={{ flexDirection: 'row', gap: 12 }}>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={{ color: colors.textSecondary, fontSize: 12, fontWeight: '600' }}>
                    Đơn giá điện (đ/kWh)
                  </Text>
                  <TextInput
                    value={elecRate}
                    onChangeText={setElecRate}
                    keyboardType="number-pad"
                    style={[styles.input, { color: colors.text, backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
                  />
                </View>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={{ color: colors.textSecondary, fontSize: 12, fontWeight: '600' }}>
                    Đơn giá nước (đ/m³)
                  </Text>
                  <TextInput
                    value={waterRate}
                    onChangeText={setWaterRate}
                    keyboardType="number-pad"
                    style={[styles.input, { color: colors.text, backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
                  />
                </View>
              </View>
            </View>

            <TouchableOpacity
              onPress={handleNextStep}
              style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
            >
              <Text style={[styles.primaryBtnText, { color: colors.primaryText }]}>Tiếp tục</Text>
            </TouchableOpacity>
          </>
        ) : (
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.cardTitle, { color: colors.text, fontSize: 18 }]}>
              Bạn muốn dùng 20 phòng demo để thử, hay bắt đầu với nhà trống?
            </Text>
            <Text style={[styles.cardHint, { color: colors.textSecondary }]}>
              Dữ liệu mẫu giúp bạn xem ngay quy trình Chốt số, Hoá đơn VietQR, Thu tiền và Báo cáo doanh thu. Bạn có thể xoá sạch dữ liệu mẫu bất cứ lúc nào trong Tài khoản › Dữ liệu.
            </Text>

            <TouchableOpacity
              onPress={() => handleFinish(true)}
              style={[styles.demoChoiceCard, { backgroundColor: colors.primarySoft, borderColor: colors.primary }]}
            >
              <Sparkles size={22} color={colors.primary} />
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.primary, fontWeight: '800', fontSize: 16 }}>
                  Dùng 20 phòng demo (Khuyên dùng)
                </Text>
                <Text style={{ color: colors.textSecondary, fontSize: 13, marginTop: 2 }}>
                  Tạo sẵn 2 dãy trọ, 20 phòng, lịch sử doanh thu và hoá đơn mẫu
                </Text>
              </View>
            </TouchableOpacity>

            <View style={[styles.divider, { backgroundColor: colors.border }]} />

            <Text style={{ color: colors.textSecondary, fontSize: 13, fontWeight: '600' }}>
              Hoặc bắt đầu với nhà trọ thật của bạn:
            </Text>
            <TextInput
              value={houseName}
              onChangeText={setHouseName}
              placeholder="VD: Nhà trọ Hẻm 12"
              placeholderTextColor={colors.textMuted}
              style={[styles.input, { color: colors.text, backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
            />
            <TouchableOpacity
              onPress={() => handleFinish(false)}
              style={[styles.secondaryBtn, { borderColor: colors.border }]}
            >
              <Text style={{ color: colors.text, fontWeight: '700', fontSize: 15 }}>
                Bắt đầu với nhà trống
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      <BankPickerModal
        visible={showBankModal}
        selectedBin={bankBin}
        onSelect={(b) => setBankBin(b.bin)}
        onClose={() => setShowBankModal(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, gap: 18, paddingBottom: 48 },
  hero: { alignItems: 'center', marginTop: 12, gap: 8 },
  logoCircle: {
    width: 60,
    height: 60,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  heroTitle: { fontSize: 24, fontWeight: '800', textAlign: 'center' },
  heroSub: { fontSize: 14, textAlign: 'center', lineHeight: 20, paddingHorizontal: 12 },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 18,
    gap: 12,
  },
  cardTitle: { fontSize: 16, fontWeight: '800' },
  cardHint: { fontSize: 13, lineHeight: 19 },
  pickerBtn: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
  },
  primaryBtn: {
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: 'center',
  },
  primaryBtnText: { fontSize: 16, fontWeight: '800' },
  demoChoiceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1.5,
  },
  divider: { height: 1, marginVertical: 4 },
  secondaryBtn: {
    paddingVertical: 13,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
});
