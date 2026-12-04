import React, { useState } from 'react';
import {
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import * as Contacts from 'expo-contacts';
import { Camera, Contact, ImageIcon, Minus, Plus, Trash2 } from 'lucide-react-native';
import { AddOrUpdateRoomInput, useApp } from '@/context/AppContext';
import { ElectricPricingMode, ExtraFeeItem, Room, WaterPricingMode } from '@/types/models';
import { generateId, parseNumericInput } from '@/utils/format';

interface Props {
  initialRoom?: Room;
  defaultHouseId?: string | null;
  submitLabel: string;
  onSubmit: (data: AddOrUpdateRoomInput) => Promise<{ ok: boolean; error?: string }>;
}

export function RoomFormView({ initialRoom, defaultHouseId, submitLabel, onSubmit }: Props) {
  const { state, colors } = useApp();
  const activeHouses = state.houses.filter((h) => !h.archived);

  const [houseId, setHouseId] = useState<string | null>(
    initialRoom ? initialRoom.houseId : defaultHouseId ?? activeHouses[0]?.id ?? null
  );
  const [roomCode, setRoomCode] = useState(initialRoom?.roomCode ?? '');
  const [floorStr, setFloorStr] = useState(String(initialRoom?.floor ?? 1));
  const [photoUri, setPhotoUri] = useState<string | null>(initialRoom?.photoUri ?? null);
  const [notes, setNotes] = useState(initialRoom?.notes ?? '');

  const [isVacant, setIsVacant] = useState(initialRoom ? initialRoom.status === 'vacant' : false);
  const [tenantName, setTenantName] = useState(initialRoom?.tenantName ?? '');
  const [tenantPhone, setTenantPhone] = useState(initialRoom?.tenantPhone ?? '');
  const [residentsCount, setResidentsCount] = useState(initialRoom?.residentsCount ?? 2);
  const [contractUntil, setContractUntil] = useState(initialRoom?.contractUntil ?? '');
  const [depositStr, setDepositStr] = useState(
    initialRoom?.deposit ? String(initialRoom.deposit) : ''
  );

  const [rentStr, setRentStr] = useState(initialRoom?.rent ? String(initialRoom.rent) : '3000000');
  const [extraFees, setExtraFees] = useState<ExtraFeeItem[]>(
    initialRoom?.extraFees ?? [
      { id: generateId('fee'), label: 'Rác & Wifi', amount: 100000 },
    ]
  );
  const [discountStr, setDiscountStr] = useState(
    initialRoom?.discount ? String(initialRoom.discount) : '0'
  );

  const [meterDayStr, setMeterDayStr] = useState(String(initialRoom?.meterDay ?? 28));
  const [collectDayStr, setCollectDayStr] = useState(String(initialRoom?.collectDay ?? 5));
  const [prevElecStr, setPrevElecStr] = useState(String(initialRoom?.prevElectric ?? 0));
  const [trackWaterMeter, setTrackWaterMeter] = useState(initialRoom?.trackWaterMeter ?? true);
  const [prevWaterStr, setPrevWaterStr] = useState(String(initialRoom?.prevWater ?? 0));

  const [useCustomElec, setUseCustomElec] = useState(initialRoom?.useCustomElectricPricing ?? false);
  const [elecMode, setElecMode] = useState<ElectricPricingMode>(
    initialRoom?.electricPricingOverride ?? 'fixed'
  );
  const [elecRateStr, setElecRateStr] = useState(
    String(initialRoom?.electricRateOverride ?? state.account.electricRate)
  );

  const [useCustomWater, setUseCustomWater] = useState(initialRoom?.useCustomWaterPricing ?? false);
  const [waterMode, setWaterMode] = useState<WaterPricingMode>(
    initialRoom?.waterPricingOverride ?? 'per_m3'
  );
  const [waterRateStr, setWaterRateStr] = useState(
    String(initialRoom?.waterRateOverride ?? state.account.waterRate)
  );
  const [flatWaterStr, setFlatWaterStr] = useState(
    String(initialRoom?.flatWaterFeeOverride ?? state.account.flatWaterFee)
  );

  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const pickPhoto = async (fromCamera: boolean) => {
    try {
      if (fromCamera) {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          Alert.alert('Cần quyền camera', 'Cho phép camera để chụp ảnh phòng.');
          return;
        }
        const res = await ImagePicker.launchCameraAsync({
          quality: 0.7,
          allowsEditing: true,
        });
        if (!res.canceled && res.assets[0]) setPhotoUri(res.assets[0].uri);
      } else {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm.granted) {
          Alert.alert('Cần quyền ảnh', 'Cho phép truy cập thư viện để chọn ảnh phòng.');
          return;
        }
        const res = await ImagePicker.launchImageLibraryAsync({
          quality: 0.7,
          allowsEditing: true,
        });
        if (!res.canceled && res.assets[0]) setPhotoUri(res.assets[0].uri);
      }
    } catch {
      Alert.alert('Lỗi', 'Không chọn được ảnh — thử lại.');
    }
  };

  const pickFromContacts = async () => {
    if (Platform.OS === 'web') {
      Alert.alert('Danh bạ', 'Chọn từ danh bạ hỗ trợ trên thiết bị iOS/Android.');
      return;
    }
    try {
      const { status } = await Contacts.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Cần quyền danh bạ', 'Cho phép truy cập danh bạ để chọn số điện thoại.');
        return;
      }
      const contact = await Contacts.presentContactPickerAsync();
      if (contact) {
        if (!tenantName.trim() && contact.name) {
          setTenantName(contact.name);
        }
        const phone = contact.phoneNumbers?.[0]?.number?.replace(/[^\d+]/g, '') ?? '';
        if (phone) setTenantPhone(phone);
      }
    } catch {
      Alert.alert('Lỗi', 'Không mở được danh bạ.');
    }
  };

  const handleAddFee = () => {
    setExtraFees((prev) => [...prev, { id: generateId('fee'), label: 'Phụ phí', amount: 50000 }]);
  };

  const handleSave = async () => {
    setError('');
    setSaving(true);
    try {
      const res = await onSubmit({
        houseId,
        roomCode,
        floor: parseInt(floorStr, 10) || 1,
        photoUri,
        notes,
        isVacant,
        tenantName,
        tenantPhone,
        residentsCount,
        contractUntil: contractUntil.trim() || null,
        deposit: parseNumericInput(depositStr),
        rent: parseNumericInput(rentStr),
        extraFees: extraFees.filter((f) => f.label.trim().length > 0),
        discount: parseNumericInput(discountStr),
        meterDay: Math.min(31, Math.max(1, parseInt(meterDayStr, 10) || 28)),
        collectDay: Math.min(31, Math.max(1, parseInt(collectDayStr, 10) || 5)),
        prevElectric: parseNumericInput(prevElecStr),
        prevWater: parseNumericInput(prevWaterStr),
        trackWaterMeter,
        useCustomElectricPricing: useCustomElec,
        electricPricingOverride: elecMode,
        electricRateOverride: parseNumericInput(elecRateStr),
        useCustomWaterPricing: useCustomWater,
        waterPricingOverride: waterMode,
        waterRateOverride: parseNumericInput(waterRateStr),
        flatWaterFeeOverride: parseNumericInput(flatWaterStr),
      });
      if (!res.ok) {
        setError(res.error || 'Dữ liệu không hợp lệ.');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      {/* 1. Tên phòng & tầng */}
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>1. Tên phòng & tầng</Text>

        {activeHouses.length > 0 && (
          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Nhà trọ / Dãy trọ</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {activeHouses.map((h) => {
                const selected = houseId === h.id;
                return (
                  <TouchableOpacity
                    key={h.id}
                    onPress={() => setHouseId(h.id)}
                    style={[
                      styles.pill,
                      {
                        backgroundColor: selected ? colors.primary : colors.surfaceSecondary,
                        borderColor: selected ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text style={{ color: selected ? colors.primaryText : colors.text, fontWeight: '600', fontSize: 13 }}>
                      {h.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        )}

        <View style={styles.row2}>
          <View style={{ flex: 1.4 }}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Tên phòng *</Text>
            <TextInput
              value={roomCode}
              onChangeText={setRoomCode}
              placeholder="VD: P101"
              placeholderTextColor={colors.textMuted}
              style={[styles.input, { color: colors.text, backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Tầng *</Text>
            <TextInput
              value={floorStr}
              onChangeText={setFloorStr}
              keyboardType="number-pad"
              placeholder="1"
              placeholderTextColor={colors.textMuted}
              style={[styles.input, { color: colors.text, backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
            />
          </View>
        </View>

        <View style={styles.fieldGroup}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Ảnh phòng</Text>
          {photoUri ? (
            <View style={{ gap: 8 }}>
              <Image source={{ uri: photoUri }} style={styles.roomPhoto} contentFit="cover" />
              <TouchableOpacity onPress={() => setPhotoUri(null)}>
                <Text style={{ color: colors.danger, fontWeight: '600', fontSize: 13 }}>Xoá ảnh phòng</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.row2}>
              <TouchableOpacity
                onPress={() => pickPhoto(true)}
                style={[styles.mediaBtn, { borderColor: colors.border, backgroundColor: colors.surfaceSecondary }]}
              >
                <Camera size={16} color={colors.primary} />
                <Text style={{ color: colors.text, fontSize: 13, fontWeight: '600' }}>Chụp ảnh</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => pickPhoto(false)}
                style={[styles.mediaBtn, { borderColor: colors.border, backgroundColor: colors.surfaceSecondary }]}
              >
                <ImageIcon size={16} color={colors.primary} />
                <Text style={{ color: colors.text, fontSize: 13, fontWeight: '600' }}>Thư viện</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        <View style={styles.fieldGroup}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Ghi chú thêm về phòng</Text>
          <TextInput
            value={notes}
            onChangeText={setNotes}
            placeholder="VD: Có gác lửng, máy lạnh Daikin 1.5HP mới lắp"
            placeholderTextColor={colors.textMuted}
            style={[styles.input, { color: colors.text, backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
          />
        </View>
      </View>

      {/* 2. Khách & Zalo */}
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.betweenRow}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>2. Khách thuê & Zalo</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text style={{ color: colors.textSecondary, fontSize: 13 }}>Phòng trống</Text>
            <Switch value={isVacant} onValueChange={setIsVacant} />
          </View>
        </View>

        {!isVacant ? (
          <>
            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Tên người thuê *</Text>
              <TextInput
                value={tenantName}
                onChangeText={setTenantName}
                placeholder="VD: anh Sơn / chị Mai"
                placeholderTextColor={colors.textMuted}
                style={[styles.input, { color: colors.text, backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
              />
            </View>

            <View style={styles.fieldGroup}>
              <View style={styles.betweenRow}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>SĐT Zalo khách</Text>
                <TouchableOpacity onPress={pickFromContacts} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Contact size={14} color={colors.primary} />
                  <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '700' }}>Chọn từ danh bạ</Text>
                </TouchableOpacity>
              </View>
              <TextInput
                value={tenantPhone}
                onChangeText={setTenantPhone}
                keyboardType="phone-pad"
                placeholder="0901234567"
                placeholderTextColor={colors.textMuted}
                style={[styles.input, { color: colors.text, backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
              />
            </View>

            <View style={styles.betweenRow}>
              <View>
                <Text style={[styles.label, { color: colors.text, marginBottom: 0 }]}>Số người ở phòng</Text>
                <Text style={{ color: colors.textMuted, fontSize: 12 }}>Ảnh hưởng định mức bậc thang theo người</Text>
              </View>
              <View style={styles.stepper}>
                <TouchableOpacity
                  onPress={() => setResidentsCount((c) => Math.max(1, c - 1))}
                  style={[styles.stepBtn, { borderColor: colors.border, backgroundColor: colors.surfaceSecondary }]}
                >
                  <Minus size={16} color={colors.text} />
                </TouchableOpacity>
                <Text style={[styles.stepVal, { color: colors.text }]}>{residentsCount}</Text>
                <TouchableOpacity
                  onPress={() => setResidentsCount((c) => c + 1)}
                  style={[styles.stepBtn, { borderColor: colors.border, backgroundColor: colors.surfaceSecondary }]}
                >
                  <Plus size={16} color={colors.text} />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.row2}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>Tiền cọc (đ)</Text>
                <TextInput
                  value={depositStr}
                  onChangeText={setDepositStr}
                  keyboardType="number-pad"
                  placeholder="3000000"
                  placeholderTextColor={colors.textMuted}
                  style={[styles.input, { color: colors.text, backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>Hạn HĐ (YYYY-MM-DD)</Text>
                <TextInput
                  value={contractUntil}
                  onChangeText={setContractUntil}
                  placeholder="2027-06-30"
                  placeholderTextColor={colors.textMuted}
                  style={[styles.input, { color: colors.text, backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
                />
              </View>
            </View>
          </>
        ) : (
          <Text style={{ color: colors.textMuted, fontSize: 13 }}>
            Phòng trống · không tính kỳ thu. Thêm khách sau bằng nút Cho thuê lại trên trang phòng.
          </Text>
        )}
      </View>

      {/* 3. Tiền thuê & phụ phí */}
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>3. Tiền thuê & phụ phí</Text>

        <View style={styles.row2}>
          <View style={{ flex: 1.3 }}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Tiền phòng / tháng (đ)</Text>
            <TextInput
              value={rentStr}
              onChangeText={setRentStr}
              keyboardType="number-pad"
              placeholder="3500000"
              placeholderTextColor={colors.textMuted}
              style={[styles.input, { color: colors.text, backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Giảm giá kỳ (đ)</Text>
            <TextInput
              value={discountStr}
              onChangeText={setDiscountStr}
              keyboardType="number-pad"
              placeholder="0"
              placeholderTextColor={colors.textMuted}
              style={[styles.input, { color: colors.text, backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
            />
          </View>
        </View>

        <View style={{ gap: 8 }}>
          <View style={styles.betweenRow}>
            <Text style={[styles.label, { color: colors.textSecondary, marginBottom: 0 }]}>
              Phụ phí (rác, wifi, gửi xe...)
            </Text>
            <TouchableOpacity onPress={handleAddFee} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Plus size={14} color={colors.primary} />
              <Text style={{ color: colors.primary, fontSize: 13, fontWeight: '700' }}>Thêm khoản</Text>
            </TouchableOpacity>
          </View>

          {extraFees.map((fee, idx) => (
            <View key={fee.id} style={styles.feeRow}>
              <TextInput
                value={fee.label}
                onChangeText={(txt) =>
                  setExtraFees((prev) => prev.map((f, i) => (i === idx ? { ...f, label: txt } : f)))
                }
                placeholder="Tên phí (Rác, Wifi...)"
                placeholderTextColor={colors.textMuted}
                style={[styles.input, { flex: 1.2, color: colors.text, backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
              />
              <TextInput
                value={String(fee.amount)}
                onChangeText={(txt) =>
                  setExtraFees((prev) =>
                    prev.map((f, i) => (i === idx ? { ...f, amount: parseNumericInput(txt) } : f))
                  )
                }
                keyboardType="number-pad"
                placeholder="Số tiền"
                placeholderTextColor={colors.textMuted}
                style={[styles.input, { flex: 1, color: colors.text, backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
              />
              <TouchableOpacity
                onPress={() => setExtraFees((prev) => prev.filter((_, i) => i !== idx))}
                style={{ padding: 8 }}
              >
                <Trash2 size={18} color={colors.danger} />
              </TouchableOpacity>
            </View>
          ))}
        </View>
      </View>

      {/* 4. Lịch & đơn giá */}
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>4. Lịch & chỉ số điện nước</Text>

        <View style={styles.row2}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Ngày chốt số (1–31)</Text>
            <TextInput
              value={meterDayStr}
              onChangeText={setMeterDayStr}
              keyboardType="number-pad"
              style={[styles.input, { color: colors.text, backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Ngày thu tiền (1–31)</Text>
            <TextInput
              value={collectDayStr}
              onChangeText={setCollectDayStr}
              keyboardType="number-pad"
              style={[styles.input, { color: colors.text, backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
            />
          </View>
        </View>

        <View style={styles.row2}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Chỉ số điện đầu kỳ</Text>
            <TextInput
              value={prevElecStr}
              onChangeText={setPrevElecStr}
              keyboardType="number-pad"
              style={[styles.input, { color: colors.text, backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Chỉ số nước đầu kỳ</Text>
            <TextInput
              value={prevWaterStr}
              onChangeText={setPrevWaterStr}
              editable={trackWaterMeter}
              keyboardType="number-pad"
              style={[styles.input, { color: colors.text, backgroundColor: colors.surfaceSecondary, borderColor: colors.border, opacity: trackWaterMeter ? 1 : 0.5 }]}
            />
          </View>
        </View>

        <View style={styles.betweenRow}>
          <Text style={{ color: colors.text, fontSize: 14 }}>Ghi đồng hồ nước</Text>
          <Switch value={trackWaterMeter} onValueChange={setTrackWaterMeter} />
        </View>

        {/* Custom electric override */}
        <View style={[styles.overrideBox, { borderColor: colors.border }]}>
          <View style={styles.betweenRow}>
            <Text style={{ color: colors.text, fontWeight: '600', fontSize: 14 }}>
              Dùng giá điện riêng cho phòng này
            </Text>
            <Switch value={useCustomElec} onValueChange={setUseCustomElec} />
          </View>
          {useCustomElec && (
            <View style={{ gap: 8, marginTop: 8 }}>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {(
                  [
                    ['fixed', 'Cố định/kWh'],
                    ['tiered_evn5', 'EVN 5 bậc'],
                    ['tiered_evn6', 'EVN 6 bậc'],
                    ['tier3', 'Theo bậc 3'],
                  ] as const
                ).map(([m, lbl]) => (
                  <TouchableOpacity
                    key={m}
                    onPress={() => setElecMode(m)}
                    style={[
                      styles.pill,
                      {
                        backgroundColor: elecMode === m ? colors.primary : colors.surfaceSecondary,
                        borderColor: elecMode === m ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text style={{ color: elecMode === m ? '#FFF' : colors.text, fontSize: 12, fontWeight: '600' }}>
                      {lbl}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              {(elecMode === 'fixed' || elecMode === 'tier3') && (
                <TextInput
                  value={elecRateStr}
                  onChangeText={setElecRateStr}
                  keyboardType="number-pad"
                  placeholder="Đơn giá đ/kWh"
                  style={[styles.input, { color: colors.text, backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
                />
              )}
            </View>
          )}
        </View>

        {/* Custom water override */}
        <View style={[styles.overrideBox, { borderColor: colors.border }]}>
          <View style={styles.betweenRow}>
            <Text style={{ color: colors.text, fontWeight: '600', fontSize: 14 }}>
              Dùng giá nước riêng cho phòng này
            </Text>
            <Switch value={useCustomWater} onValueChange={setUseCustomWater} />
          </View>
          {useCustomWater && (
            <View style={{ gap: 8, marginTop: 8 }}>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {(
                  [
                    ['per_m3', 'Theo m³'],
                    ['tiered_hcmc', 'Bậc TP.HCM'],
                    ['tiered_hanoi', 'Bậc Hà Nội'],
                    ['flat', 'Nước khoán'],
                  ] as const
                ).map(([m, lbl]) => (
                  <TouchableOpacity
                    key={m}
                    onPress={() => setWaterMode(m)}
                    style={[
                      styles.pill,
                      {
                        backgroundColor: waterMode === m ? colors.primary : colors.surfaceSecondary,
                        borderColor: waterMode === m ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text style={{ color: waterMode === m ? '#FFF' : colors.text, fontSize: 12, fontWeight: '600' }}>
                      {lbl}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              {waterMode === 'per_m3' && (
                <TextInput
                  value={waterRateStr}
                  onChangeText={setWaterRateStr}
                  keyboardType="number-pad"
                  placeholder="Đơn giá đ/m³"
                  style={[styles.input, { color: colors.text, backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
                />
              )}
              {waterMode === 'flat' && (
                <TextInput
                  value={flatWaterStr}
                  onChangeText={setFlatWaterStr}
                  keyboardType="number-pad"
                  placeholder="Nước khoán đ/tháng"
                  style={[styles.input, { color: colors.text, backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
                />
              )}
            </View>
          )}
        </View>
      </View>

      {Boolean(error) && (
        <View style={[styles.errBanner, { backgroundColor: colors.dangerSoft, borderColor: colors.danger }]}>
          <Text style={{ color: colors.danger, fontWeight: '700', fontSize: 14 }}>{error}</Text>
        </View>
      )}

      <TouchableOpacity
        disabled={saving}
        onPress={handleSave}
        style={[styles.saveBtn, { backgroundColor: colors.primary, opacity: saving ? 0.6 : 1 }]}
      >
        <Text style={[styles.saveBtnText, { color: colors.primaryText }]}>
          {isVacant ? 'Lưu phòng trống' : submitLabel}
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 48, gap: 16 },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 14,
  },
  sectionTitle: { fontSize: 16, fontWeight: '800' },
  fieldGroup: { gap: 6 },
  label: { fontSize: 13, fontWeight: '600', marginBottom: 4 },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
  },
  row2: { flexDirection: 'row', gap: 12 },
  betweenRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  mediaBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 10,
    borderWidth: 1,
  },
  roomPhoto: { width: '100%', height: 160, borderRadius: 12 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepBtn: {
    width: 34,
    height: 34,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepVal: { fontSize: 16, fontWeight: '800', minWidth: 20, textAlign: 'center' },
  feeRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  overrideBox: { borderTopWidth: 1, paddingTop: 12 },
  errBanner: { padding: 12, borderRadius: 12, borderWidth: 1 },
  saveBtn: {
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: 'center',
  },
  saveBtnText: { fontSize: 16, fontWeight: '800' },
});
