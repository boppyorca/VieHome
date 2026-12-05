import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import * as Clipboard from 'expo-clipboard';
import { useLocalSearchParams } from 'expo-router';
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  MessageCircle,
  ShieldCheck,
} from 'lucide-react-native';
import { fetchPublicInvoiceByToken } from '@/services/publicInvoice';
import type { PublicInvoiceData } from '@/types/models';
import { formatVnd } from '@/utils/format';
import {
  buildVietQrDeeplinkUrl,
  buildVietQrImageUrl,
  sanitizeVietQrAddInfo,
} from '@/utils/vietqr';
import { findBankByBin } from '@/constants/banks';

const QUICK_BANK_APPS = [
  { appId: 'vcb', label: 'VCB' },
  { appId: 'mb', label: 'MB' },
  { appId: 'tcb', label: 'TCB' },
  { appId: 'bidv', label: 'BIDV' },
  { appId: 'acb', label: 'ACB' },
  { appId: 'tpb', label: 'TPB' },
];

export default function PublicInvoiceScreen() {
  const { token } = useLocalSearchParams<{ token: string }>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [invoice, setInvoice] = useState<PublicInvoiceData | null>(null);

  useEffect(() => {
    if (!token) return;
    let active = true;
    void fetchPublicInvoiceByToken(token).then((res) => {
      if (!active) return;
      setInvoice(res.data);
      setError(res.error);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [token]);

  if (loading) {
    return (
      <View style={styles.centerBox}>
        <ActivityIndicator size="large" color="#2563EB" />
        <Text style={styles.mutedText}>Đang tải phiếu báo tiền phòng...</Text>
      </View>
    );
  }

  if (!invoice || error) {
    return (
      <View style={styles.centerBox}>
        <Text style={styles.errorTitle}>Không thể mở hoá đơn</Text>
        <Text style={styles.mutedText}>{error ?? 'Liên kết không hợp lệ.'}</Text>
      </View>
    );
  }

  const remaining = Math.max(0, invoice.totalAmount - invoice.paidAmount);
  const isPaid = remaining === 0 && invoice.totalAmount > 0;
  const transferMemo = sanitizeVietQrAddInfo(
    `${invoice.paymentCode ? `${invoice.paymentCode} ` : ''}Tien phong ${invoice.roomCode} T${invoice.cycleLabel.replace('/', ' ')}`
  );
  const bankMeta = findBankByBin(invoice.bank?.bankBin);
  const qrUrl =
    !isPaid && invoice.bank?.bankBin && invoice.bank?.bankAccountNumber
      ? buildVietQrImageUrl({
          bankBin: invoice.bank.bankBin,
          accountNumber: invoice.bank.bankAccountNumber,
          accountName: invoice.bank.bankAccountName,
          amount: remaining,
          addInfo: transferMemo,
        })
      : null;

  const openZaloDispute = async () => {
    const phone = invoice.landlordZaloPhone.replace(/[^\d]/g, '');
    if (!phone) {
      Alert.alert('Chưa có SĐT Zalo', 'Vui lòng liên hệ trực tiếp với chủ trọ.');
      return;
    }
    const url = `https://zalo.me/${phone}`;
    await Linking.openURL(url);
  };

  const copyText = async (val: string, label: string) => {
    await Clipboard.setStringAsync(val);
    Alert.alert('Đã sao chép', `${label}: ${val}`);
  };

  const openBankApp = async (appId: string) => {
    if (!invoice.bank?.bankBin || !invoice.bank?.bankAccountNumber) return;
    const url = buildVietQrDeeplinkUrl({
      appId,
      bankBin: invoice.bank.bankBin,
      accountNumber: invoice.bank.bankAccountNumber,
      accountName: invoice.bank.bankAccountName,
      amount: remaining,
      addInfo: transferMemo,
    });
    if (!url) return;
    await Linking.openURL(url);
  };

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Variant A: Fintech Sticky-Pay Header */}
        <View style={styles.headerCard}>
          <View style={styles.headerTop}>
            <View style={{ flex: 1 }}>
              <Text style={styles.houseLabel}>{invoice.houseName}</Text>
              <Text style={styles.roomTitle}>
                Phòng {invoice.roomCode} · Kỳ {invoice.cycleLabel}
              </Text>
              {invoice.tenantName ? (
                <Text style={styles.tenantSub}>Khách thuê: {invoice.tenantName}</Text>
              ) : null}
            </View>
            <View
              style={[
                styles.statusBadge,
                { backgroundColor: isPaid ? '#DCFCE7' : '#FEF3C7' },
              ]}
            >
              <Text
                style={{
                  color: isPaid ? '#15803D' : '#B45309',
                  fontWeight: '700',
                  fontSize: 12,
                }}
              >
                {isPaid ? 'Đã thanh toán' : 'Chờ thanh toán'}
              </Text>
            </View>
          </View>

          <View style={styles.amountBox}>
            <Text style={styles.amountLabel}>
              {isPaid ? 'Tổng đã thanh toán' : 'Số tiền cần thanh toán'}
            </Text>
            <Text style={styles.amountValue}>
              {isPaid ? formatVnd(invoice.paidAmount) : formatVnd(remaining)}
            </Text>
            {invoice.dueDate ? (
              <Text style={styles.dueText}>Hạn thanh toán: {invoice.dueDate}</Text>
            ) : null}
          </View>
        </View>

        {/* Itemized Breakdown */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Chi tiết hoá đơn</Text>

          <LineRow label="Tiền phòng" value={formatVnd(invoice.rent)} />

          {invoice.currElectric !== null ? (
            <LineRow
              label={`Điện (${invoice.prevElectric} → ${invoice.currElectric}: ${
                invoice.currElectric - invoice.prevElectric
              } kWh)`}
              value={formatVnd(invoice.electricCost)}
            />
          ) : null}

          {invoice.trackWaterMeter && invoice.currWater !== null ? (
            <LineRow
              label={`Nước (${invoice.prevWater} → ${invoice.currWater}: ${
                invoice.currWater - invoice.prevWater
              } m³)`}
              value={formatVnd(
                invoice.waterCost + invoice.waterDrainageCost + invoice.waterVatCost
              )}
            />
          ) : invoice.waterCost > 0 ? (
            <LineRow label="Nước khoán" value={formatVnd(invoice.waterCost)} />
          ) : null}

          {invoice.extraFees.map((fee) =>
            fee.amount > 0 ? (
              <LineRow key={fee.id} label={fee.label} value={formatVnd(fee.amount)} />
            ) : null
          )}

          {invoice.priorDebt > 0 ? (
            <LineRow label="Nợ kỳ trước" value={formatVnd(invoice.priorDebt)} accent="#DC2626" />
          ) : invoice.priorDebt < 0 ? (
            <LineRow
              label="Tiền trả trước kỳ trước"
              value={`-${formatVnd(Math.abs(invoice.priorDebt))}`}
              accent="#15803D"
            />
          ) : null}

          {invoice.discount > 0 ? (
            <LineRow
              label="Giảm giá"
              value={`-${formatVnd(invoice.discount)}`}
              accent="#15803D"
            />
          ) : null}

          <View style={styles.divider} />
          <LineRow label="Tổng cộng" value={formatVnd(invoice.totalAmount)} bold />
          {invoice.paidAmount > 0 && !isPaid ? (
            <LineRow
              label="Đã thanh toán"
              value={`-${formatVnd(invoice.paidAmount)}`}
              accent="#15803D"
            />
          ) : null}

          {/* Variant C Dispute Link */}
          <TouchableOpacity onPress={() => void openZaloDispute()} style={styles.disputeLink}>
            <MessageCircle size={15} color="#2563EB" />
            <Text style={styles.disputeText}>Chỉ số bị lệch? Nhắn Zalo báo chủ trọ</Text>
          </TouchableOpacity>
        </View>

        {/* Payment Section (Hidden when Paid) */}
        {isPaid ? (
          <View style={[styles.sectionCard, { alignItems: 'center', paddingVertical: 24 }]}>
            <CheckCircle2 size={44} color="#16A34A" />
            <Text style={{ fontSize: 17, fontWeight: '800', color: '#15803D', marginTop: 8 }}>
              Hoá đơn đã hoàn tất
            </Text>
            <Text style={styles.mutedText}>Cảm ơn bạn đã thanh toán đúng hạn.</Text>
          </View>
        ) : (
          <View style={styles.sectionCard}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <ShieldCheck size={18} color="#2563EB" />
              <Text style={styles.sectionTitle}>Chuyển khoản nhanh VietQR</Text>
            </View>

            {qrUrl ? (
              <View style={styles.qrWrap}>
                <Image source={{ uri: qrUrl }} style={styles.qrImage} contentFit="contain" />
              </View>
            ) : null}

            {invoice.bank?.bankAccountNumber ? (
              <View style={styles.bankInfoBox}>
                <Text style={styles.bankName}>
                  {bankMeta ? bankMeta.shortName : invoice.bank.bankBin} ·{' '}
                  {invoice.bank.bankAccountName}
                </Text>
                <View style={styles.copyRow}>
                  <Text style={styles.copyLabel}>STK: {invoice.bank.bankAccountNumber}</Text>
                  <TouchableOpacity
                    onPress={() => void copyText(invoice.bank.bankAccountNumber, 'STK')}
                    style={styles.copyBtn}
                  >
                    <Copy size={14} color="#2563EB" />
                    <Text style={styles.copyBtnText}>Copy STK</Text>
                  </TouchableOpacity>
                </View>
                <View style={styles.copyRow}>
                  <Text style={styles.copyLabel} numberOfLines={1}>
                    Nội dung: {transferMemo}
                  </Text>
                  <TouchableOpacity
                    onPress={() => void copyText(transferMemo, 'Nội dung CK')}
                    style={styles.copyBtn}
                  >
                    <Copy size={14} color="#2563EB" />
                    <Text style={styles.copyBtnText}>Copy</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : null}

            <Text style={styles.quickAppTitle}>Mở nhanh app ngân hàng</Text>
            <View style={styles.quickAppRow}>
              {QUICK_BANK_APPS.map((b) => (
                <TouchableOpacity
                  key={b.appId}
                  onPress={() => void openBankApp(b.appId)}
                  style={styles.quickAppChip}
                >
                  <Text style={styles.quickAppText}>{b.label}</Text>
                  <ExternalLink size={12} color="#1E40AF" />
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function LineRow({
  label,
  value,
  bold,
  accent,
}: {
  label: string;
  value: string;
  bold?: boolean;
  accent?: string;
}) {
  return (
    <View style={styles.lineRow}>
      <Text style={[styles.lineLabel, bold && { fontWeight: '800', color: '#0F172A' }]}>
        {label}
      </Text>
      <Text
        style={[
          styles.lineValue,
          bold && { fontWeight: '800', fontSize: 16, color: '#0F172A' },
          accent ? { color: accent } : null,
        ]}
      >
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F1F5F9' },
  scrollContent: { padding: 16, gap: 14, maxWidth: 560, width: '100%', alignSelf: 'center', paddingBottom: 40 },
  centerBox: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 10, backgroundColor: '#F1F5F9' },
  errorTitle: { fontSize: 18, fontWeight: '800', color: '#0F172A' },
  mutedText: { fontSize: 13.5, color: '#64748B', textAlign: 'center' },
  headerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 14,
  },
  headerTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  houseLabel: { fontSize: 12, fontWeight: '700', color: '#2563EB', textTransform: 'uppercase' },
  roomTitle: { fontSize: 20, fontWeight: '800', color: '#0F172A', marginTop: 2 },
  tenantSub: { fontSize: 13, color: '#475569', marginTop: 2 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  amountBox: { backgroundColor: '#EFF6FF', borderRadius: 12, padding: 14, gap: 4 },
  amountLabel: { fontSize: 12, fontWeight: '600', color: '#1E40AF' },
  amountValue: { fontSize: 28, fontWeight: '900', color: '#1D4ED8' },
  dueText: { fontSize: 12, color: '#475569' },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 10,
  },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: '#0F172A' },
  lineRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  lineLabel: { flex: 1, fontSize: 13.5, color: '#475569' },
  lineValue: { fontSize: 13.5, fontWeight: '600', color: '#0F172A' },
  divider: { height: 1, backgroundColor: '#E2E8F0', marginVertical: 4 },
  disputeLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  disputeText: { fontSize: 13, fontWeight: '600', color: '#2563EB' },
  qrWrap: { alignItems: 'center', paddingVertical: 8 },
  qrImage: { width: 230, height: 260, borderRadius: 12 },
  bankInfoBox: { backgroundColor: '#F8FAFC', borderRadius: 12, padding: 12, gap: 8, borderWidth: 1, borderColor: '#E2E8F0' },
  bankName: { fontSize: 13.5, fontWeight: '700', color: '#0F172A' },
  copyRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  copyLabel: { flex: 1, fontSize: 13, color: '#334155', fontWeight: '600' },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#DBEAFE',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  copyBtnText: { fontSize: 12, fontWeight: '700', color: '#1D4ED8' },
  quickAppTitle: { fontSize: 12.5, fontWeight: '700', color: '#64748B', marginTop: 4 },
  quickAppRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  quickAppChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    backgroundColor: '#EFF6FF',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  quickAppText: { fontSize: 13, fontWeight: '700', color: '#1E40AF' },
});
