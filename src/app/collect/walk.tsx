import React, { useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Camera, CheckCircle2, ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useApp } from '@/context/AppContext';
import { useAuth } from '@/context/AuthContext';
import { isCycleMeterComplete } from '@/utils/pricing';
import { checkMeterAnomaly, getHistoricalUsages } from '@/utils/anomalyGuard';
import {
  compressMeterPhoto,
  extractMeterDigitsWithOcr,
  uploadMeterProofAndCleanup,
} from '@/services/meterOcrAndProof';
import { Room, RoomCycle } from '@/types/models';

export default function WalkScreen() {
  const { state, colors, selectedHouseId } = useApp();
  const router = useRouter();

  const { queue, totalCount } = useMemo(() => {
    const openMap = new Map(
      state.cycles.filter((c) => c.status === 'open').map((c) => [c.roomId, c])
    );
    const allOpen = state.rooms.filter((r) => {
      if (r.status !== 'occupied') return false;
      if (selectedHouseId === 'unassigned' && r.houseId !== null) return false;
      if (
        selectedHouseId !== 'all' &&
        selectedHouseId !== 'unassigned' &&
        r.houseId !== selectedHouseId
      ) {
        return false;
      }
      return openMap.has(r.id);
    });
    const pending = allOpen
      .filter((r) => {
        const cyc = openMap.get(r.id);
        return cyc && !isCycleMeterComplete(cyc, r, state.account);
      })
      .map((room) => ({ room, cycle: openMap.get(room.id)! }))
      .sort((a, b) => {
        if (a.room.floor !== b.room.floor) return a.room.floor - b.room.floor;
        return a.room.roomCode.localeCompare(b.room.roomCode);
      });
    return { queue: pending, totalCount: allOpen.length };
  }, [selectedHouseId, state.account, state.cycles, state.rooms]);

  const [idx, setIdx] = useState(0);
  const clampedIdx = Math.min(idx, Math.max(0, queue.length - 1));
  const current = queue[clampedIdx];

  if (queue.length === 0 || !current) {
    return (
      <View style={[styles.doneWrap, { backgroundColor: colors.bg }]}>
        <CheckCircle2 size={52} color={colors.success} />
        <Text style={{ color: colors.text, fontSize: 20, fontWeight: '800', marginTop: 12 }}>
          Đã chốt xong tất cả phòng!
        </Text>
        <Text style={{ color: colors.textSecondary, fontSize: 14, textAlign: 'center' }}>
          Chuyển sang tab Hoá đơn để gửi VietQR qua Zalo cho khách thuê.
        </Text>
        <TouchableOpacity
          onPress={() => router.replace('/(tabs)/invoices')}
          style={[styles.primaryBtn, { backgroundColor: colors.primary, marginTop: 14 }]}
        >
          <Text style={{ color: '#FFF', fontWeight: '800', fontSize: 15 }}>
            Mở danh sách Hoá đơn
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <WalkRoomStep
      key={current.room.id}
      room={current.room}
      cycle={current.cycle}
      remainingCount={queue.length}
      totalCount={totalCount}
      idx={clampedIdx}
      onPrev={() => setIdx((i) => Math.max(0, i - 1))}
      onNext={() => setIdx((i) => Math.min(queue.length - 1, i + 1))}
    />
  );
}

function WalkRoomStep({
  room,
  cycle,
  remainingCount,
  totalCount,
  idx,
  onPrev,
  onNext,
}: {
  room: Room;
  cycle: RoomCycle;
  remainingCount: number;
  totalCount: number;
  idx: number;
  onPrev: () => void;
  onNext: () => void;
}) {
  const { state, colors, saveMeterReading } = useApp();
  const { user } = useAuth();
  const [ocrMeter, setOcrMeter] = useState<'electric' | 'water' | null>(null);
  const [elecStr, setElecStr] = useState(
    cycle.currElectric !== null ? String(cycle.currElectric) : ''
  );
  const [waterStr, setWaterStr] = useState(
    cycle.currWater !== null ? String(cycle.currWater) : ''
  );
  const [error, setError] = useState('');

  const parsedElec = elecStr.trim() === '' ? null : parseInt(elecStr.replace(/[^\d]/g, ''), 10);
  const parsedWater = waterStr.trim() === '' ? null : parseInt(waterStr.replace(/[^\d]/g, ''), 10);

  const elecAnomaly = useMemo(
    () =>
      checkMeterAnomaly({
        prevReading: cycle.prevElectric,
        currReading: parsedElec !== null && !Number.isNaN(parsedElec) ? parsedElec : null,
        historicalUsages: getHistoricalUsages(state.cycles, room.id, 'electric'),
        meterLabel: 'điện',
        unitLabel: 'kWh',
      }),
    [cycle.prevElectric, parsedElec, room.id, state.cycles]
  );

  const waterAnomaly = useMemo(
    () =>
      room.trackWaterMeter
        ? checkMeterAnomaly({
            prevReading: cycle.prevWater,
            currReading: parsedWater !== null && !Number.isNaN(parsedWater) ? parsedWater : null,
            historicalUsages: getHistoricalUsages(state.cycles, room.id, 'water'),
            meterLabel: 'nước',
            unitLabel: 'm³',
          })
        : null,
    [cycle.prevWater, parsedWater, room.id, room.trackWaterMeter, state.cycles]
  );

  const captureOcr = async (meter: 'electric' | 'water') => {
    const p = await ImagePicker.requestCameraPermissionsAsync();
    if (!p.granted) return;
    const res = await ImagePicker.launchCameraAsync({ quality: 0.75 });
    if (res.canceled || !res.assets[0]) return;
    const compressed = await compressMeterPhoto(res.assets[0].uri);
    if (user) {
      void uploadMeterProofAndCleanup({
        userId: user.id,
        roomId: room.id,
        cycleId: cycle.id,
        meterType: meter,
        compressedUri: compressed.uri,
      });
    }
    setOcrMeter(meter);
    try {
      const ocr = await extractMeterDigitsWithOcr(compressed.base64, meter);
      if (ocr.reading !== null) {
        if (meter === 'electric') setElecStr(String(ocr.reading));
        else setWaterStr(String(ocr.reading));
      }
    } finally {
      setOcrMeter(null);
    }
  };

  const handleSaveAndNext = async () => {
    const eVal = elecStr.trim() === '' ? null : parseInt(elecStr.replace(/[^\d]/g, ''), 10);
    const wVal = waterStr.trim() === '' ? null : parseInt(waterStr.replace(/[^\d]/g, ''), 10);
    const res = await saveMeterReading({
      roomId: room.id,
      currElectric: eVal !== null && !Number.isNaN(eVal) ? eVal : null,
      currWater: wVal !== null && !Number.isNaN(wVal) ? wVal : null,
    });
    if (!res.ok) {
      setError(res.error || 'Chỉ số không hợp lệ.');
      return;
    }
    setError('');
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <View style={[styles.progressCard, { backgroundColor: colors.primarySoft, borderColor: colors.primary }]}>
        <Text style={{ color: colors.primary, fontWeight: '800', fontSize: 13 }}>
          Đã chốt {Math.max(0, totalCount - remainingCount)}/{totalCount} phòng · Còn {remainingCount} phòng · Tầng {room.floor}
        </Text>
        <View
          style={{
            height: 6,
            borderRadius: 999,
            backgroundColor: colors.surface,
            overflow: 'hidden',
            marginTop: 6,
          }}
        >
          <View
            style={{
              height: '100%',
              borderRadius: 999,
              backgroundColor: colors.success,
              width: `${totalCount > 0 ? Math.round(((totalCount - remainingCount) / totalCount) * 100) : 0}%`,
            }}
          />
        </View>
        <Text style={{ color: colors.text, fontSize: 20, fontWeight: '800', marginTop: 6 }}>
          {room.roomCode} · {room.tenantName}
        </Text>
        {ocrMeter ? (
          <Text style={{ color: colors.brandAccent, fontSize: 12, fontWeight: '700', marginTop: 4 }}>
            Đang đọc số đồng hồ {ocrMeter === 'electric' ? 'điện' : 'nước'}… (bạn vẫn có thể nhập tay)
          </Text>
        ) : null}
      </View>

      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ color: colors.textSecondary, fontWeight: '700', fontSize: 13 }}>
            ⚡ CHỈ SỐ ĐIỆN MỚI (Số cũ: {cycle.prevElectric})
          </Text>
          <TouchableOpacity onPress={() => void captureOcr('electric')} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Camera size={15} color={colors.primary} />
            <Text style={{ color: colors.primary, fontSize: 12.5, fontWeight: '700' }}>Chụp OCR</Text>
          </TouchableOpacity>
        </View>
        <TextInput
          value={elecStr}
          onChangeText={setElecStr}
          keyboardType="number-pad"
          placeholder={`≥ ${cycle.prevElectric}`}
          placeholderTextColor={colors.textMuted}
          style={[styles.bigInput, { color: colors.text, backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
        />
        {elecAnomaly ? (
          <View style={{ backgroundColor: '#FFFBEB', borderColor: '#F59E0B', borderWidth: 1, borderRadius: 8, padding: 8 }}>
            <Text style={{ color: '#B45309', fontSize: 12, fontWeight: '600' }}>{elecAnomaly.message}</Text>
          </View>
        ) : null}

        {room.trackWaterMeter && (
          <>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
              <Text style={{ color: colors.textSecondary, fontWeight: '700', fontSize: 13 }}>
                💧 CHỈ SỐ NƯỚC MỚI (Số cũ: {cycle.prevWater})
              </Text>
              <TouchableOpacity onPress={() => void captureOcr('water')} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Camera size={15} color={colors.primary} />
                <Text style={{ color: colors.primary, fontSize: 12.5, fontWeight: '700' }}>Chụp OCR</Text>
              </TouchableOpacity>
            </View>
            <TextInput
              value={waterStr}
              onChangeText={setWaterStr}
              keyboardType="number-pad"
              placeholder={`≥ ${cycle.prevWater}`}
              placeholderTextColor={colors.textMuted}
              style={[styles.bigInput, { color: colors.text, backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
            />
            {waterAnomaly ? (
              <View style={{ backgroundColor: '#FFFBEB', borderColor: '#F59E0B', borderWidth: 1, borderRadius: 8, padding: 8 }}>
                <Text style={{ color: '#B45309', fontSize: 12, fontWeight: '600' }}>{waterAnomaly.message}</Text>
              </View>
            ) : null}
          </>
        )}

        {Boolean(error) && (
          <Text style={{ color: colors.danger, fontWeight: '700', fontSize: 13.5 }}>{error}</Text>
        )}
      </View>

      <View style={styles.navRow}>
        <TouchableOpacity
          disabled={idx === 0}
          onPress={onPrev}
          style={[styles.outlineBtn, { borderColor: colors.border, opacity: idx === 0 ? 0.4 : 1 }]}
        >
          <ChevronLeft size={18} color={colors.text} />
          <Text style={{ color: colors.text, fontWeight: '700' }}>Trước</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handleSaveAndNext}
          style={[styles.primaryBtn, { flex: 1.5, backgroundColor: colors.primary }]}
        >
          <Text style={{ color: '#FFF', fontWeight: '800', fontSize: 15 }}>Lưu & Sang phòng kế</Text>
        </TouchableOpacity>

        <TouchableOpacity
          disabled={idx >= remainingCount - 1}
          onPress={onNext}
          style={[
            styles.outlineBtn,
            { borderColor: colors.border, opacity: idx >= remainingCount - 1 ? 0.4 : 1 },
          ]}
        >
          <Text style={{ color: colors.text, fontWeight: '700' }}>Bỏ qua</Text>
          <ChevronRight size={18} color={colors.text} />
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 14, paddingBottom: 48 },
  doneWrap: { flex: 1, padding: 28, alignItems: 'center', justifyContent: 'center', gap: 6 },
  progressCard: { padding: 18, borderRadius: 16, borderWidth: 1 },
  card: { borderRadius: 16, borderWidth: 1, padding: 16, gap: 10 },
  bigInput: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontSize: 22,
    fontWeight: '800',
  },
  navRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  outlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 13,
    borderRadius: 12,
    borderWidth: 1,
  },
  primaryBtn: {
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
