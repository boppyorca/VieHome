import React, { useMemo, useState } from 'react';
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
import * as ImagePicker from 'expo-image-picker';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Camera, Droplets, FileText, ImageIcon, ScanText, Trash2, Zap } from 'lucide-react-native';
import { useApp } from '@/context/AppContext';
import { useAuth } from '@/context/AuthContext';
import { calculateElectric, calculateWater } from '@/utils/pricing';
import { formatVnd } from '@/utils/format';
import { checkMeterAnomaly, getHistoricalUsages } from '@/utils/anomalyGuard';
import {
  compressMeterPhoto,
  extractMeterDigitsWithOcr,
  uploadMeterProofAndCleanup,
} from '@/services/meterOcrAndProof';

export default function CollectDetailScreen() {
  const { roomId } = useLocalSearchParams<{ roomId: string }>();
  const { state, colors, getOpenCycleForRoom, saveMeterReading, removeMeterPhoto } = useApp();
  const { user } = useAuth();
  const router = useRouter();

  const room = state.rooms.find((r) => r.id === roomId);
  const openCycle = room ? getOpenCycleForRoom(room.id) : undefined;

  const [elecStr, setElecStr] = useState(
    openCycle?.currElectric !== null && openCycle?.currElectric !== undefined
      ? String(openCycle.currElectric)
      : ''
  );
  const [waterStr, setWaterStr] = useState(
    openCycle?.currWater !== null && openCycle?.currWater !== undefined
      ? String(openCycle.currWater)
      : ''
  );
  const [elecPhoto, setElecPhoto] = useState<string | null>(openCycle?.electricPhotoUri ?? null);
  const [waterPhoto, setWaterPhoto] = useState<string | null>(openCycle?.waterPhotoUri ?? null);
  const [ocrHint, setOcrHint] = useState('');
  const [error, setError] = useState('');

  const parsedElec = elecStr.trim() === '' ? null : parseInt(elecStr.replace(/[^\d]/g, ''), 10);
  const parsedWater = waterStr.trim() === '' ? null : parseInt(waterStr.replace(/[^\d]/g, ''), 10);

  const elecPreview = useMemo(() => {
    if (!room || !openCycle) return null;
    return calculateElectric(
      openCycle.prevElectric,
      Number.isNaN(parsedElec as number) ? null : parsedElec,
      openCycle.residentsCount,
      room,
      state.account
    );
  }, [openCycle, parsedElec, room, state.account]);

  const waterPreview = useMemo(() => {
    if (!room || !openCycle) return null;
    return calculateWater(
      openCycle.prevWater,
      Number.isNaN(parsedWater as number) ? null : parsedWater,
      openCycle.residentsCount,
      room,
      state.account
    );
  }, [openCycle, parsedWater, room, state.account]);

  const elecAnomaly = useMemo(() => {
    if (!room || !openCycle) return null;
    return checkMeterAnomaly({
      prevReading: openCycle.prevElectric,
      currReading: parsedElec !== null && !Number.isNaN(parsedElec) ? parsedElec : null,
      historicalUsages: getHistoricalUsages(state.cycles, room.id, 'electric'),
      meterLabel: 'điện',
      unitLabel: 'kWh',
    });
  }, [openCycle, parsedElec, room, state.cycles]);

  const waterAnomaly = useMemo(() => {
    if (!room || !openCycle || !room.trackWaterMeter) return null;
    return checkMeterAnomaly({
      prevReading: openCycle.prevWater,
      currReading: parsedWater !== null && !Number.isNaN(parsedWater) ? parsedWater : null,
      historicalUsages: getHistoricalUsages(state.cycles, room.id, 'water'),
      meterLabel: 'nước',
      unitLabel: 'm³',
    });
  }, [openCycle, parsedWater, room, state.cycles]);

  if (!room || !openCycle) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: colors.textMuted }}>Không tìm thấy kỳ chốt số cho phòng này.</Text>
      </View>
    );
  }

  const captureMeterPhoto = async (meter: 'electric' | 'water', fromCamera: boolean) => {
    try {
      const result = fromCamera
        ? await (async () => {
            const p = await ImagePicker.requestCameraPermissionsAsync();
            if (!p.granted) {
              Alert.alert('Cần quyền camera', 'Cho phép dùng camera để chụp đồng hồ.');
              return null;
            }
            return ImagePicker.launchCameraAsync({ quality: 0.75, allowsEditing: true });
          })()
        : await (async () => {
            const p = await ImagePicker.requestMediaLibraryPermissionsAsync();
            if (!p.granted) {
              Alert.alert('Cần quyền ảnh', 'Cho phép truy cập thư viện để chọn ảnh đồng hồ.');
              return null;
            }
            return ImagePicker.launchImageLibraryAsync({ quality: 0.75, allowsEditing: true });
          })();

      if (!result || result.canceled || !result.assets[0]) return;
      const rawUri = result.assets[0].uri;
      const compressed = await compressMeterPhoto(rawUri);
      const displayUri = compressed.uri;

      if (meter === 'electric') {
        setElecPhoto(displayUri);
      } else {
        setWaterPhoto(displayUri);
      }

      if (user) {
        void uploadMeterProofAndCleanup({
          userId: user.id,
          roomId: room.id,
          cycleId: openCycle.id,
          meterType: meter,
          compressedUri: compressed.uri,
        });
      }

      const ocr = await extractMeterDigitsWithOcr(compressed.base64, meter);
      if (ocr.reading !== null) {
        if (meter === 'electric') setElecStr(String(ocr.reading));
        else setWaterStr(String(ocr.reading));
        setOcrHint(`OCR Gemini Flash đọc được số ${ocr.reading} — vui lòng kiểm tra lại trước khi lưu.`);
      } else {
        setOcrHint('Đã nén & lưu ảnh đồng hồ — nhập chỉ số bên dưới.');
      }
    } catch {
      Alert.alert('Lỗi', 'Không mở được ảnh — hãy nhập chỉ số trực tiếp bên dưới.');
    }
  };

  const handleSave = async (openInvoiceAfter = false) => {
    setError('');
    const res = await saveMeterReading({
      roomId: room.id,
      currElectric: parsedElec !== null && !Number.isNaN(parsedElec) ? parsedElec : null,
      currWater: parsedWater !== null && !Number.isNaN(parsedWater) ? parsedWater : null,
      electricPhotoUri: elecPhoto,
      waterPhotoUri: waterPhoto,
    });
    if (!res.ok) {
      setError(res.error || 'Không lưu được chỉ số.');
      return;
    }
    if (res.warningResend) {
      Alert.alert('Tổng tiền đã thay đổi', 'Hãy gửi lại hoá đơn mới cho khách qua Zalo.');
    }
    if (openInvoiceAfter) {
      router.replace(`/invoice/${openCycle.id}`);
    } else {
      router.back();
    }
  };

  const estimatedTotal = Math.max(
    0,
    openCycle.rent +
      (elecPreview?.totalCost ?? 0) +
      (waterPreview?.totalCost ?? 0) +
      openCycle.extraFeesTotal +
      openCycle.priorDebt -
      openCycle.discount
  );

  return (
    <>
      <Stack.Screen options={{ title: `Chốt số · ${room.roomCode}` }} />

      <ScrollView
        style={{ flex: 1, backgroundColor: colors.bg }}
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[styles.headerBanner, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={{ color: colors.text, fontSize: 17, fontWeight: '800' }}>
            Phòng {room.roomCode} · {openCycle.tenantName}
          </Text>
          <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
            Kỳ {openCycle.cycleLabel} · {openCycle.residentsCount} người ở
          </Text>
          {openCycle.paidAmount > 0 && (
            <Text style={{ color: colors.warning, fontSize: 12.5, fontWeight: '600', marginTop: 4 }}>
              Lưu ý: Phòng đã thu {formatVnd(openCycle.paidAmount)} kỳ này. Sửa chỉ số sẽ tính lại số tiền phải thu.
            </Text>
          )}
        </View>

        {Boolean(ocrHint) && (
          <View style={[styles.ocrBanner, { backgroundColor: colors.infoSoft, borderColor: colors.info }]}>
            <ScanText size={18} color={colors.info} />
            <Text style={{ color: colors.text, fontSize: 13, flex: 1 }}>{ocrHint}</Text>
          </View>
        )}

        {/* Electric Meter Card */}
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.betweenRow}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Zap size={18} color={colors.warning} />
              <Text style={[styles.cardTitle, { color: colors.text }]}>Đồng hồ Điện (kWh)</Text>
            </View>
            <Text style={{ color: colors.textMuted, fontSize: 13 }}>
              Số cũ: <Text style={{ fontWeight: '700', color: colors.text }}>{openCycle.prevElectric}</Text>
            </Text>
          </View>

          <TextInput
            value={elecStr}
            onChangeText={setElecStr}
            keyboardType="number-pad"
            placeholder={`Nhập số mới (≥ ${openCycle.prevElectric})`}
            placeholderTextColor={colors.textMuted}
            style={[styles.meterInput, { color: colors.text, backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
          />

          {elecPreview && parsedElec !== null && parsedElec >= openCycle.prevElectric && (
            <View style={[styles.calcBox, { backgroundColor: colors.surfaceSecondary }]}>
              <Text style={{ color: colors.text, fontWeight: '700', fontSize: 13.5 }}>
                Tiêu thụ {elecPreview.usage} kWh = {formatVnd(elecPreview.totalCost)}
              </Text>
              {elecPreview.breakdown.map((b) => (
                <Text key={b.tier} style={{ color: colors.textSecondary, fontSize: 12 }}>
                  • Bậc {b.tier} ({b.rangeLabel}): {b.volume} kWh × {formatVnd(b.rate)} ={' '}
                  {formatVnd(b.amount)}
                </Text>
              ))}
            </View>
          )}

          {elecPhoto ? (
            <View style={{ gap: 6 }}>
              <Image source={{ uri: elecPhoto }} style={styles.meterPhoto} contentFit="cover" />
              <TouchableOpacity
                onPress={() => {
                  setElecPhoto(null);
                  removeMeterPhoto(room.id, 'electric');
                }}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
              >
                <Trash2 size={14} color={colors.danger} />
                <Text style={{ color: colors.danger, fontSize: 12.5, fontWeight: '600' }}>
                  Xoá ảnh điện
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.photoBtnRow}>
              <TouchableOpacity
                onPress={() => captureMeterPhoto('electric', true)}
                style={[styles.photoBtn, { borderColor: colors.border }]}
              >
                <Camera size={15} color={colors.primary} />
                <Text style={{ color: colors.text, fontSize: 13, fontWeight: '600' }}>
                  Chụp đồng hồ (OCR)
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => captureMeterPhoto('electric', false)}
                style={[styles.photoBtn, { borderColor: colors.border }]}
              >
                <ImageIcon size={15} color={colors.primary} />
                <Text style={{ color: colors.text, fontSize: 13, fontWeight: '600' }}>Thư viện</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Water Meter Card */}
        {elecAnomaly ? (
          <View style={{ backgroundColor: '#FFFBEB', borderColor: '#F59E0B', borderWidth: 1, borderRadius: 10, padding: 10 }}>
            <Text style={{ color: '#B45309', fontSize: 12.5, fontWeight: '600' }}>{elecAnomaly.message}</Text>
          </View>
        ) : null}
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.betweenRow}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Droplets size={18} color={colors.info} />
              <Text style={[styles.cardTitle, { color: colors.text }]}>Đồng hồ Nước (m³)</Text>
            </View>
            {room.trackWaterMeter && (
              <Text style={{ color: colors.textMuted, fontSize: 13 }}>
                Số cũ: <Text style={{ fontWeight: '700', color: colors.text }}>{openCycle.prevWater}</Text>
              </Text>
            )}
          </View>

          {room.trackWaterMeter ? (
            <>
              <TextInput
                value={waterStr}
                onChangeText={setWaterStr}
                keyboardType="number-pad"
                placeholder={`Nhập số mới (≥ ${openCycle.prevWater})`}
                placeholderTextColor={colors.textMuted}
                style={[styles.meterInput, { color: colors.text, backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
              />

              {waterPreview && parsedWater !== null && parsedWater >= openCycle.prevWater && (
                <View style={[styles.calcBox, { backgroundColor: colors.surfaceSecondary }]}>
                  <Text style={{ color: colors.text, fontWeight: '700', fontSize: 13.5 }}>
                    Tiêu thụ {waterPreview.usage} m³ = {formatVnd(waterPreview.totalCost)}
                  </Text>
                  {waterPreview.breakdown.map((b) => (
                    <Text key={b.tier} style={{ color: colors.textSecondary, fontSize: 12 }}>
                      • Bậc {b.tier} ({b.rangeLabel}): {b.volume} m³ × {formatVnd(b.rate)} ={' '}
                      {formatVnd(b.amount)}
                    </Text>
                  ))}
                </View>
              )}

              {waterAnomaly ? (
                <View style={{ backgroundColor: '#FFFBEB', borderColor: '#F59E0B', borderWidth: 1, borderRadius: 10, padding: 10 }}>
                  <Text style={{ color: '#B45309', fontSize: 12.5, fontWeight: '600' }}>{waterAnomaly.message}</Text>
                </View>
              ) : null}
              {waterPhoto ? (
                <View style={{ gap: 6 }}>
                  <Image source={{ uri: waterPhoto }} style={styles.meterPhoto} contentFit="cover" />
                  <TouchableOpacity
                    onPress={() => {
                      setWaterPhoto(null);
                      removeMeterPhoto(room.id, 'water');
                    }}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
                  >
                    <Trash2 size={14} color={colors.danger} />
                    <Text style={{ color: colors.danger, fontSize: 12.5, fontWeight: '600' }}>
                      Xoá ảnh nước
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.photoBtnRow}>
                  <TouchableOpacity
                    onPress={() => captureMeterPhoto('water', true)}
                    style={[styles.photoBtn, { borderColor: colors.border }]}
                  >
                    <Camera size={15} color={colors.primary} />
                    <Text style={{ color: colors.text, fontSize: 13, fontWeight: '600' }}>
                      Chụp đồng hồ (OCR)
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => captureMeterPhoto('water', false)}
                    style={[styles.photoBtn, { borderColor: colors.border }]}
                  >
                    <ImageIcon size={15} color={colors.primary} />
                    <Text style={{ color: colors.text, fontSize: 13, fontWeight: '600' }}>Thư viện</Text>
                  </TouchableOpacity>
                </View>
              )}
            </>
          ) : (
            <Text style={{ color: colors.textSecondary, fontSize: 14 }}>
              Phòng này dùng chế độ Nước khoán / Không ghi đồng hồ nước ({waterPreview?.summaryLabel}).
            </Text>
          )}
        </View>

        {/* Estimated total preview */}
        <View style={[styles.totalPreview, { backgroundColor: colors.primarySoft, borderColor: colors.primary }]}>
          <Text style={{ color: colors.textSecondary, fontSize: 13, fontWeight: '600' }}>
            Tạm tính tổng hoá đơn kỳ này
          </Text>
          <Text style={{ color: colors.primary, fontSize: 20, fontWeight: '800' }}>
            {formatVnd(estimatedTotal)}
          </Text>
        </View>

        {Boolean(error) && (
          <Text style={{ color: colors.danger, fontWeight: '700', fontSize: 14 }}>{error}</Text>
        )}

        <View style={{ flexDirection: 'row', gap: 10 }}>
          <TouchableOpacity
            onPress={() => handleSave(false)}
            style={[styles.saveBtn, { flex: 1, backgroundColor: colors.primary }]}
          >
            <Text style={{ color: '#FFF', fontWeight: '800', fontSize: 15 }}>Lưu chỉ số</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => handleSave(true)}
            style={[
              styles.saveBtn,
              { flex: 1.2, backgroundColor: colors.success, flexDirection: 'row', gap: 6 },
            ]}
          >
            <FileText size={16} color="#FFF" />
            <Text style={{ color: '#FFF', fontWeight: '800', fontSize: 15 }}>Lưu & Xem hoá đơn</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 14, paddingBottom: 48 },
  headerBanner: { padding: 15, borderRadius: 14, borderWidth: 1, gap: 3 },
  ocrBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  card: { borderRadius: 16, borderWidth: 1, padding: 16, gap: 12 },
  betweenRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { fontSize: 15.5, fontWeight: '800' },
  meterInput: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 20,
    fontWeight: '800',
  },
  calcBox: { padding: 10, borderRadius: 10, gap: 3 },
  photoBtnRow: { flexDirection: 'row', gap: 10 },
  photoBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  meterPhoto: { width: '100%', height: 150, borderRadius: 10 },
  totalPreview: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
    borderRadius: 14,
    borderWidth: 1,
  },
  saveBtn: {
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
