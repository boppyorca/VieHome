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
import { useRouter } from 'expo-router';
import { RotateCcw } from 'lucide-react-native';
import { useApp } from '@/context/AppContext';
import { ElectricPricingMode, PricingTier, WaterPricingMode } from '@/types/models';
import {
  DEFAULT_EVN5_TIERS,
  DEFAULT_EVN6_TIERS,
  DEFAULT_HANOI_WATER_TIERS,
  DEFAULT_HCMC_WATER_TIERS,
} from '@/utils/pricing';
import { parseNumericInput } from '@/utils/format';

export default function ProfilePricingScreen() {
  const { state, colors, updateAccount } = useApp();
  const router = useRouter();
  const acc = state.account;

  const [elecMode, setElecMode] = useState<ElectricPricingMode>(acc.electricPricing);
  const [elecRate, setElecRate] = useState(String(acc.electricRate));
  const [elecTier3Rate, setElecTier3Rate] = useState(String(acc.electricTier3Rate));
  const [elecPerCapita, setElecPerCapita] = useState(acc.electricPerCapita);
  const [evn5, setEvn5] = useState<PricingTier[]>(acc.evn5Tiers);
  const [evn6, setEvn6] = useState<PricingTier[]>(acc.evn6Tiers);

  const [waterMode, setWaterMode] = useState<WaterPricingMode>(acc.waterPricing);
  const [waterRate, setWaterRate] = useState(String(acc.waterRate));
  const [flatWater, setFlatWater] = useState(String(acc.flatWaterFee));
  const [hcmcTiers, setHcmcTiers] = useState<PricingTier[]>(acc.hcmcWaterTiers);
  const [hanoiTiers, setHanoiTiers] = useState<PricingTier[]>(acc.hanoiWaterTiers);
  const [drainagePct, setDrainagePct] = useState(String(acc.drainagePercent));
  const [waterVatPct, setWaterVatPct] = useState(String(acc.waterVatPercent));
  const [drainageVatPct, setDrainageVatPct] = useState(String(acc.drainageVatPercent));

  const handleSave = async () => {
    await updateAccount({
      electricPricing: elecMode,
      electricRate: Math.max(1, parseNumericInput(elecRate)),
      electricTier3Rate: Math.max(1, parseNumericInput(elecTier3Rate)),
      electricPerCapita: elecPerCapita,
      evn5Tiers: evn5,
      evn6Tiers: evn6,
      waterPricing: waterMode,
      waterRate: Math.max(1, parseNumericInput(waterRate)),
      flatWaterFee: parseNumericInput(flatWater),
      hcmcWaterTiers: hcmcTiers,
      hanoiWaterTiers: hanoiTiers,
      drainagePercent: Math.min(100, parseNumericInput(drainagePct)),
      waterVatPercent: Math.min(100, parseNumericInput(waterVatPct)),
      drainageVatPercent: Math.min(100, parseNumericInput(drainageVatPct)),
    });
    Alert.alert('Đã lưu giá điện nước', 'Các hoá đơn chưa gửi đã được cập nhật theo đơn giá mới.');
    router.back();
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={{ color: colors.textSecondary, fontSize: 13, lineHeight: 19 }}>
        Giá mặc định áp dụng cho tất cả phòng. Mỗi phòng vẫn có thể chỉnh giá riêng ở Sửa phòng › Lịch & chỉ số.
      </Text>

      {/* ELECTRIC */}
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>⚡ Cách tính Điện mặc định</Text>

        {(
          [
            ['fixed', 'Cố định giá từng kWh'],
            ['tiered_evn5', 'Bậc thang 5 bậc (EVN từ 11/2026)'],
            ['tiered_evn6', 'Bậc thang 6 bậc (cũ trước 11/2026)'],
            ['tier3', 'Toàn bộ theo bậc 3'],
          ] as const
        ).map(([mode, label]) => (
          <TouchableOpacity
            key={mode}
            onPress={() => setElecMode(mode)}
            style={[
              styles.radioRow,
              {
                backgroundColor: elecMode === mode ? colors.primarySoft : colors.surfaceSecondary,
                borderColor: elecMode === mode ? colors.primary : colors.border,
              },
            ]}
          >
            <Text style={{ color: colors.text, fontWeight: '700', fontSize: 14 }}>{label}</Text>
          </TouchableOpacity>
        ))}

        {elecMode === 'fixed' && (
          <View>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Đơn giá điện (đ/kWh)</Text>
            <TextInput
              value={elecRate}
              onChangeText={setElecRate}
              keyboardType="number-pad"
              style={[styles.input, { color: colors.text, backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
            />
          </View>
        )}

        {elecMode === 'tier3' && (
          <View>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Đơn giá bậc 3 (đ/kWh)</Text>
            <TextInput
              value={elecTier3Rate}
              onChangeText={setElecTier3Rate}
              keyboardType="number-pad"
              style={[styles.input, { color: colors.text, backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
            />
          </View>
        )}

        {(elecMode === 'tiered_evn5' || elecMode === 'tiered_evn6') && (
          <View style={{ gap: 10 }}>
            <View style={styles.betweenRow}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.text, fontWeight: '600', fontSize: 13.5 }}>
                  Nhân hạn mức bậc theo đầu người
                </Text>
                <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                  Nhân định mức từng bậc với số người ở phòng
                </Text>
              </View>
              <Switch value={elecPerCapita} onValueChange={setElecPerCapita} />
            </View>

            <View style={styles.betweenRow}>
              <Text style={{ color: colors.textSecondary, fontWeight: '700', fontSize: 13 }}>
                Tùy chỉnh giá từng bậc (đ/kWh)
              </Text>
              <TouchableOpacity
                onPress={() =>
                  elecMode === 'tiered_evn5'
                    ? setEvn5(DEFAULT_EVN5_TIERS.map((t) => ({ ...t })))
                    : setEvn6(DEFAULT_EVN6_TIERS.map((t) => ({ ...t })))
                }
                style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
              >
                <RotateCcw size={13} color={colors.primary} />
                <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '700' }}>
                  Biểu giá EVN gốc
                </Text>
              </TouchableOpacity>
            </View>

            {(elecMode === 'tiered_evn5' ? evn5 : evn6).map((t, idx) => (
              <View key={t.tier} style={styles.tierRow}>
                <Text style={{ color: colors.text, fontSize: 13, flex: 1.2 }}>
                  Bậc {t.tier} ({t.label})
                </Text>
                <TextInput
                  value={String(t.rate)}
                  onChangeText={(txt) => {
                    const val = parseNumericInput(txt);
                    if (elecMode === 'tiered_evn5') {
                      setEvn5((prev) => prev.map((x, i) => (i === idx ? { ...x, rate: val } : x)));
                    } else {
                      setEvn6((prev) => prev.map((x, i) => (i === idx ? { ...x, rate: val } : x)));
                    }
                  }}
                  keyboardType="number-pad"
                  style={[styles.tierInput, { color: colors.text, backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
                />
              </View>
            ))}
          </View>
        )}
      </View>

      {/* WATER */}
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>💧 Cách tính Nước mặc định</Text>

        {(
          [
            ['per_m3', 'Đồng hồ × giá từng m³'],
            ['tiered_hcmc', 'Bậc thang TP.HCM (theo đầu người)'],
            ['tiered_hanoi', 'Bậc thang Hà Nội (theo m³)'],
            ['flat', 'Nước khoán (đ/tháng)'],
          ] as const
        ).map(([mode, label]) => (
          <TouchableOpacity
            key={mode}
            onPress={() => setWaterMode(mode)}
            style={[
              styles.radioRow,
              {
                backgroundColor: waterMode === mode ? colors.primarySoft : colors.surfaceSecondary,
                borderColor: waterMode === mode ? colors.primary : colors.border,
              },
            ]}
          >
            <Text style={{ color: colors.text, fontWeight: '700', fontSize: 14 }}>{label}</Text>
          </TouchableOpacity>
        ))}

        {waterMode === 'per_m3' && (
          <View>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Đơn giá nước (đ/m³)</Text>
            <TextInput
              value={waterRate}
              onChangeText={setWaterRate}
              keyboardType="number-pad"
              style={[styles.input, { color: colors.text, backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
            />
          </View>
        )}

        {waterMode === 'flat' && (
          <View>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Nước khoán (đ/tháng)</Text>
            <TextInput
              value={flatWater}
              onChangeText={setFlatWater}
              keyboardType="number-pad"
              style={[styles.input, { color: colors.text, backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
            />
          </View>
        )}

        {(waterMode === 'tiered_hcmc' || waterMode === 'tiered_hanoi') && (
          <View style={{ gap: 8 }}>
            <View style={styles.betweenRow}>
              <Text style={{ color: colors.textSecondary, fontWeight: '700', fontSize: 13 }}>
                Đơn giá từng bậc (đ/m³)
              </Text>
              <TouchableOpacity
                onPress={() =>
                  waterMode === 'tiered_hcmc'
                    ? setHcmcTiers(DEFAULT_HCMC_WATER_TIERS.map((t) => ({ ...t })))
                    : setHanoiTiers(DEFAULT_HANOI_WATER_TIERS.map((t) => ({ ...t })))
                }
                style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
              >
                <RotateCcw size={13} color={colors.primary} />
                <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '700' }}>
                  Mặc định
                </Text>
              </TouchableOpacity>
            </View>

            {(waterMode === 'tiered_hcmc' ? hcmcTiers : hanoiTiers).map((t, idx) => (
              <View key={t.tier} style={styles.tierRow}>
                <Text style={{ color: colors.text, fontSize: 13, flex: 1.2 }}>
                  Bậc {t.tier} ({t.label})
                </Text>
                <TextInput
                  value={String(t.rate)}
                  onChangeText={(txt) => {
                    const val = parseNumericInput(txt);
                    if (waterMode === 'tiered_hcmc') {
                      setHcmcTiers((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, rate: val } : x))
                      );
                    } else {
                      setHanoiTiers((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, rate: val } : x))
                      );
                    }
                  }}
                  keyboardType="number-pad"
                  style={[styles.tierInput, { color: colors.text, backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
                />
              </View>
            ))}
          </View>
        )}

        {/* Drainage & VAT */}
        <View style={[styles.taxSection, { borderTopColor: colors.border }]}>
          <Text style={{ color: colors.textSecondary, fontWeight: '700', fontSize: 13 }}>
            Phí thoát nước & VAT (không bắt buộc)
          </Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.textMuted, fontSize: 11.5 }}>Thoát nước (%)</Text>
              <TextInput
                value={drainagePct}
                onChangeText={setDrainagePct}
                keyboardType="number-pad"
                style={[styles.input, { color: colors.text, backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.textMuted, fontSize: 11.5 }}>VAT nước (%)</Text>
              <TextInput
                value={waterVatPct}
                onChangeText={setWaterVatPct}
                keyboardType="number-pad"
                style={[styles.input, { color: colors.text, backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.textMuted, fontSize: 11.5 }}>VAT thoát (%)</Text>
              <TextInput
                value={drainageVatPct}
                onChangeText={setDrainageVatPct}
                keyboardType="number-pad"
                style={[styles.input, { color: colors.text, backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
              />
            </View>
          </View>
        </View>
      </View>

      <TouchableOpacity onPress={handleSave} style={[styles.saveBtn, { backgroundColor: colors.primary }]}>
        <Text style={{ color: '#FFF', fontWeight: '800', fontSize: 16 }}>Lưu giá điện nước</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 14, paddingBottom: 48 },
  card: { borderRadius: 16, borderWidth: 1, padding: 16, gap: 10 },
  sectionTitle: { fontSize: 16, fontWeight: '800', marginBottom: 2 },
  radioRow: { padding: 12, borderRadius: 10, borderWidth: 1 },
  label: { fontSize: 12.5, fontWeight: '600', marginBottom: 4 },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15 },
  betweenRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  tierRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  tierInput: { flex: 0.8, borderWidth: 1, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8, fontSize: 14, fontWeight: '700' },
  taxSection: { borderTopWidth: 1, paddingTop: 12, marginTop: 4, gap: 8 },
  saveBtn: { paddingVertical: 15, borderRadius: 12, alignItems: 'center' },
});
