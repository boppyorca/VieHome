import React, { useRef, useState } from 'react';
import {
  Alert,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import ViewShot from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import * as Clipboard from 'expo-clipboard';
import { Stack, useLocalSearchParams } from 'expo-router';
import { Check, CheckCircle2, MessageCircle, RotateCw, Share2 } from 'lucide-react-native';
import { useApp } from '@/context/AppContext';
import { InvoiceImageCard } from '@/components/pt/InvoiceImageCard';
import { CycleOpenModal, PartialPaymentModal } from '@/components/pt/ActionSheets';
import { buildInvoiceZaloMessage, resolvePayoutBank } from '@/utils/vietqr';
import { buildPublicInvoiceShareUrl } from '@/services/publicInvoice';

export default function InvoiceDetailScreen() {
  const { cycleId } = useLocalSearchParams<{ cycleId: string }>();
  const { state, colors, markInvoiceSent, recordFullPayment } = useApp();
  const shotRef = useRef<React.ComponentRef<typeof ViewShot>>(null);

  const [showPartial, setShowPartial] = useState(false);
  const [showNextCycle, setShowNextCycle] = useState(false);

  const cycle = state.cycles.find((c) => c.id === cycleId);
  const room = cycle ? state.rooms.find((r) => r.id === cycle.roomId) : undefined;
  const house = room?.houseId ? state.houses.find((h) => h.id === room.houseId) : undefined;

  if (!cycle || !room) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: colors.textMuted }}>Không tải được hoá đơn.</Text>
      </View>
    );
  }

  const bank = resolvePayoutBank(house, state.account);
  const remaining = Math.max(0, cycle.totalAmount - cycle.paidAmount);

  const handleSharePng = async () => {
    if (Platform.OS === 'web') {
      Alert.alert(
        'Chia sẻ hoá đơn',
        'Trên Web, hãy dùng nút Copy & Mở Zalo bên cạnh để sao chép toàn bộ nội dung hoá đơn.'
      );
      return;
    }
    try {
      const uri = await shotRef.current?.capture?.();
      if (uri && (await Sharing.isAvailableAsync())) {
        await markInvoiceSent(cycle.id, true);
        await Sharing.shareAsync(uri, {
          mimeType: 'image/png',
          dialogTitle: `Hoá đơn ${room.roomCode} · ${cycle.cycleLabel}`,
        });
      }
    } catch {
      Alert.alert('Lỗi', 'Không chia sẻ được hình hoá đơn.');
    }
  };

  const handleSendZalo = async () => {
    const msg = buildInvoiceZaloMessage({
      houseName: house?.name ?? '',
      room,
      cycle,
      bank,
      publicUrl: buildPublicInvoiceShareUrl(cycle.publicToken),
    });
    await Clipboard.setStringAsync(msg);
    await markInvoiceSent(cycle.id, true);

    const phone = room.tenantPhone.replace(/[^\d]/g, '');
    if (phone) {
      const url = `https://zalo.me/${phone}`;
      if (await Linking.canOpenURL(url)) {
        await Linking.openURL(url);
        return;
      }
    }
    Alert.alert('Đã sao chép hoá đơn', 'Nội dung hoá đơn đã được copy — hãy dán vào chat Zalo.');
  };

  return (
    <>
      <Stack.Screen options={{ title: `Hoá đơn ${room.roomCode} · ${cycle.cycleLabel}` }} />

      <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={styles.container}>
        <ViewShot ref={shotRef} options={{ format: 'png', quality: 0.96 }}>
          <InvoiceImageCard house={house} room={room} cycle={cycle} bank={bank} />
        </ViewShot>

        {/* Share & Zalo Actions */}
        <View style={styles.btnGrid}>
          <TouchableOpacity
            onPress={handleSharePng}
            style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
          >
            <Share2 size={17} color="#FFF" />
            <Text style={styles.btnTextWhite}>Tải / Chia sẻ ảnh</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleSendZalo}
            style={[styles.primaryBtn, { backgroundColor: '#0068FF' }]}
          >
            <MessageCircle size={17} color="#FFF" />
            <Text style={styles.btnTextWhite}>Copy & Mở Zalo</Text>
          </TouchableOpacity>
        </View>

        {/* Status & Collection Actions */}
        <View style={[styles.manageCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.betweenRow}>
            <Text style={{ color: colors.text, fontWeight: '800', fontSize: 15 }}>
              Trạng thái gửi & thu tiền
            </Text>
            <TouchableOpacity
              onPress={() => markInvoiceSent(cycle.id, !cycle.invoiceSent)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}
            >
              <Check size={15} color={cycle.invoiceSent ? colors.success : colors.textMuted} />
              <Text
                style={{
                  color: cycle.invoiceSent ? colors.success : colors.primary,
                  fontWeight: '700',
                  fontSize: 13,
                }}
              >
                {cycle.invoiceSent ? 'Đã đánh dấu gửi' : 'Đánh dấu đã gửi'}
              </Text>
            </TouchableOpacity>
          </View>

          {cycle.status === 'open' && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {remaining > 0 && (
                <>
                  <TouchableOpacity
                    onPress={() => recordFullPayment(cycle.id)}
                    style={[styles.collectBtn, { backgroundColor: colors.success }]}
                  >
                    <CheckCircle2 size={15} color="#FFF" />
                    <Text style={{ color: '#FFF', fontWeight: '700', fontSize: 13 }}>
                      Đã thu đủ
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => setShowPartial(true)}
                    style={[styles.collectOutline, { borderColor: colors.border }]}
                  >
                    <Text style={{ color: colors.text, fontWeight: '700', fontSize: 13 }}>
                      Đóng 1 phần
                    </Text>
                  </TouchableOpacity>
                </>
              )}

              <TouchableOpacity
                onPress={() => setShowNextCycle(true)}
                style={[styles.collectOutline, { borderColor: colors.primary }]}
              >
                <RotateCw size={14} color={colors.primary} />
                <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 13 }}>
                  Mở kỳ tiếp theo
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </ScrollView>

      <PartialPaymentModal
        visible={showPartial}
        room={room}
        cycle={cycle}
        onClose={() => setShowPartial(false)}
      />

      <CycleOpenModal
        visible={showNextCycle}
        room={room}
        cycle={cycle}
        onClose={() => setShowNextCycle(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 14, paddingBottom: 48 },
  btnGrid: { flexDirection: 'row', gap: 10 },
  primaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 13,
    borderRadius: 12,
  },
  btnTextWhite: { color: '#FFF', fontSize: 14, fontWeight: '800' },
  manageCard: { borderRadius: 16, borderWidth: 1, padding: 16, gap: 12 },
  betweenRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  collectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  collectOutline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
});
