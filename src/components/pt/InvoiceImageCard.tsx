import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Image } from 'expo-image';
import { QrCode } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { BankConfig, House, Room, RoomCycle } from '@/types/models';
import { findBankByBin } from '@/constants/banks';
import { formatDateVi, formatVnd } from '@/utils/format';
import { buildTransferContent, buildVietQrImageUrl } from '@/utils/vietqr';

interface Props {
  house: House | undefined;
  room: Room;
  cycle: RoomCycle;
  bank: BankConfig | null;
}

/**
 * Clean, high-contrast light invoice card designed for both inline viewing and PNG image export.
 */
export function InvoiceImageCard({ house, room, cycle, bank }: Props) {
  const router = useRouter();
  const remaining = Math.max(0, cycle.totalAmount - cycle.paidAmount);
  const transferContent = buildTransferContent(room, cycle);

  const qrUrl = bank
    ? buildVietQrImageUrl({
        bankBin: bank.bankBin,
        accountNumber: bank.bankAccountNumber,
        accountName: bank.bankAccountName,
        amount: remaining > 0 ? remaining : cycle.totalAmount,
        addInfo: transferContent,
      })
    : null;

  const bankMeta = bank ? findBankByBin(bank.bankBin) : undefined;

  return (
    <View style={styles.card}>
      {/* Header */}
      <View style={styles.headerBanner}>
        <View style={{ flex: 1 }}>
          <Text style={styles.brandTag}>PHIẾU TRỌ · HOÁ ĐƠN TIỀN PHÒNG</Text>
          <Text style={styles.roomTitle}>
            Phòng {room.roomCode} · Kỳ {cycle.cycleLabel}
          </Text>
          {house && <Text style={styles.houseSubtitle}>{house.name}</Text>}
        </View>
        <View style={styles.duePill}>
          <Text style={styles.duePillLabel}>Hạn thu</Text>
          <Text style={styles.duePillDate}>{formatDateVi(cycle.dueDate)}</Text>
        </View>
      </View>

      {/* Tenant info */}
      <View style={styles.metaBox}>
        <View style={styles.metaRow}>
          <Text style={styles.metaLabel}>Khách thuê</Text>
          <Text style={styles.metaValue}>
            {cycle.tenantName || '—'} ({cycle.residentsCount} người)
          </Text>
        </View>
        <View style={styles.metaRow}>
          <Text style={styles.metaLabel}>Chu kỳ tính</Text>
          <Text style={styles.metaValue}>
            {formatDateVi(cycle.startDate)} – {formatDateVi(cycle.endDate)}
          </Text>
        </View>
      </View>

      {/* Line items */}
      <View style={styles.linesSection}>
        <View style={styles.lineItem}>
          <Text style={styles.lineTitle}>Tiền phòng</Text>
          <Text style={styles.lineAmount}>{formatVnd(cycle.rent)}</Text>
        </View>

        {/* Electric */}
        <View style={styles.lineItemBlock}>
          <View style={styles.lineItem}>
            <Text style={styles.lineTitle}>Tiền điện</Text>
            <Text style={styles.lineAmount}>{formatVnd(cycle.electricCost)}</Text>
          </View>
          <Text style={styles.lineSub}>
            {cycle.currElectric !== null
              ? `Số cũ ${cycle.prevElectric} → số mới ${cycle.currElectric} (${
                  cycle.currElectric - cycle.prevElectric
                } kWh)`
              : 'Chưa chốt chỉ số điện'}
          </Text>
          {cycle.electricBreakdown.length > 1 &&
            cycle.electricBreakdown.map((b) => (
              <Text key={b.tier} style={styles.tierDetail}>
                • Bậc {b.tier} ({b.rangeLabel}): {b.volume} kWh × {formatVnd(b.rate)} ={' '}
                {formatVnd(b.amount)}
              </Text>
            ))}
        </View>

        {/* Water */}
        <View style={styles.lineItemBlock}>
          <View style={styles.lineItem}>
            <Text style={styles.lineTitle}>Tiền nước</Text>
            <Text style={styles.lineAmount}>{formatVnd(cycle.waterCost)}</Text>
          </View>
          <Text style={styles.lineSub}>
            {cycle.trackWaterMeter && cycle.currWater !== null
              ? `Số cũ ${cycle.prevWater} → số mới ${cycle.currWater} (${
                  cycle.currWater - cycle.prevWater
                } m³)`
              : cycle.waterSummary}
          </Text>
          {cycle.waterBreakdown.length > 1 &&
            cycle.waterBreakdown.map((b) => (
              <Text key={b.tier} style={styles.tierDetail}>
                • Bậc {b.tier} ({b.rangeLabel}): {b.volume} m³ × {formatVnd(b.rate)} ={' '}
                {formatVnd(b.amount)}
              </Text>
            ))}
          {cycle.waterDrainageCost > 0 && (
            <Text style={styles.tierDetail}>
              • Phí thoát nước: {formatVnd(cycle.waterDrainageCost)}
            </Text>
          )}
          {cycle.waterVatCost > 0 && (
            <Text style={styles.tierDetail}>• VAT nước/thoát nước: {formatVnd(cycle.waterVatCost)}</Text>
          )}
        </View>

        {/* Extra Fees */}
        {cycle.extraFees.map((fee) =>
          fee.amount > 0 ? (
            <View key={fee.id} style={styles.lineItem}>
              <Text style={styles.lineTitle}>{fee.label}</Text>
              <Text style={styles.lineAmount}>{formatVnd(fee.amount)}</Text>
            </View>
          ) : null
        )}

        {/* Prior Debt */}
        {cycle.priorDebt > 0 && (
          <View style={styles.lineItem}>
            <Text style={[styles.lineTitle, { color: '#DC2626' }]}>Nợ kỳ trước</Text>
            <Text style={[styles.lineAmount, { color: '#DC2626' }]}>
              {formatVnd(cycle.priorDebt)}
            </Text>
          </View>
        )}

        {/* Discount */}
        {cycle.discount > 0 && (
          <View style={styles.lineItem}>
            <Text style={[styles.lineTitle, { color: '#16A34A' }]}>Giảm giá</Text>
            <Text style={[styles.lineAmount, { color: '#16A34A' }]}>
              -{formatVnd(cycle.discount)}
            </Text>
          </View>
        )}
      </View>

      {/* Totals */}
      <View style={styles.totalBox}>
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>TỔNG HOÁ ĐƠN</Text>
          <Text style={styles.totalValue}>{formatVnd(cycle.totalAmount)}</Text>
        </View>
        {cycle.paidAmount > 0 && (
          <>
            <View style={[styles.totalRow, { marginTop: 6 }]}>
              <Text style={styles.paidLabel}>Đã đóng</Text>
              <Text style={styles.paidValue}>{formatVnd(cycle.paidAmount)}</Text>
            </View>
            <View style={[styles.totalRow, { marginTop: 4 }]}>
              <Text style={styles.remainLabel}>Còn phải thu</Text>
              <Text style={styles.remainValue}>{formatVnd(remaining)}</Text>
            </View>
          </>
        )}
      </View>

      {/* VietQR Section */}
      {qrUrl && bank ? (
        <View style={styles.qrSection}>
          <Image source={{ uri: qrUrl }} style={styles.qrImage} contentFit="contain" />
          <View style={styles.qrInfo}>
            <Text style={styles.qrBadge}>VietQR · Quét để chuyển khoản</Text>
            <Text style={styles.bankName}>
              {bankMeta ? `${bankMeta.shortName} (${bankMeta.code})` : `BIN ${bank.bankBin}`}
            </Text>
            <Text style={styles.bankAcc}>{bank.bankAccountNumber}</Text>
            {Boolean(bank.bankAccountName) && (
              <Text style={styles.bankHolder}>{bank.bankAccountName.toUpperCase()}</Text>
            )}
            <View style={styles.memoBox}>
              <Text style={styles.memoLabel}>Nội dung CK:</Text>
              <Text style={styles.memoValue}>{transferContent}</Text>
            </View>
          </View>
        </View>
      ) : (
        <TouchableOpacity
          onPress={() => router.push('/profile/bank')}
          style={styles.missingQrBox}
        >
          <QrCode size={22} color="#0F6CBD" />
          <View style={{ flex: 1 }}>
            <Text style={styles.missingQrTitle}>Chưa cài STK nhận tiền</Text>
            <Text style={styles.missingQrSub}>
              Chạm để thêm STK ngân hàng và tạo mã VietQR trên hoá đơn.
            </Text>
          </View>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
  },
  headerBanner: {
    backgroundColor: '#0F6CBD',
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  brandTag: {
    color: '#BFDBFE',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
    marginBottom: 4,
  },
  roomTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
  },
  houseSubtitle: {
    color: '#E0F2FE',
    fontSize: 13,
    marginTop: 2,
  },
  duePill: {
    backgroundColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    alignItems: 'flex-end',
  },
  duePillLabel: { color: '#DBEAFE', fontSize: 11 },
  duePillDate: { color: '#FFFFFF', fontSize: 13, fontWeight: '700', marginTop: 1 },
  metaBox: {
    paddingHorizontal: 18,
    paddingVertical: 12,
    backgroundColor: '#F8FAFC',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    gap: 6,
  },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between' },
  metaLabel: { color: '#64748B', fontSize: 13 },
  metaValue: { color: '#0F172A', fontSize: 13, fontWeight: '600' },
  linesSection: {
    padding: 18,
    gap: 12,
  },
  lineItemBlock: { gap: 3 },
  lineItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  lineTitle: { color: '#1E293B', fontSize: 14, fontWeight: '600' },
  lineAmount: { color: '#0F172A', fontSize: 14, fontWeight: '700' },
  lineSub: { color: '#64748B', fontSize: 12 },
  tierDetail: { color: '#475569', fontSize: 11, paddingLeft: 6 },
  totalBox: {
    marginHorizontal: 18,
    padding: 14,
    borderRadius: 12,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  totalLabel: { color: '#1E3A8A', fontSize: 14, fontWeight: '800' },
  totalValue: { color: '#0F6CBD', fontSize: 20, fontWeight: '800' },
  paidLabel: { color: '#15803D', fontSize: 13, fontWeight: '600' },
  paidValue: { color: '#15803D', fontSize: 14, fontWeight: '700' },
  remainLabel: { color: '#B45309', fontSize: 13, fontWeight: '700' },
  remainValue: { color: '#D97706', fontSize: 16, fontWeight: '800' },
  qrSection: {
    margin: 18,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  qrImage: {
    width: 125,
    height: 125,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
  },
  qrInfo: { flex: 1, gap: 3 },
  qrBadge: {
    color: '#0F6CBD',
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 2,
  },
  bankName: { color: '#334155', fontSize: 13, fontWeight: '600' },
  bankAcc: { color: '#0F172A', fontSize: 16, fontWeight: '800', letterSpacing: 0.4 },
  bankHolder: { color: '#475569', fontSize: 12, fontWeight: '600' },
  memoBox: {
    marginTop: 6,
    padding: 6,
    borderRadius: 6,
    backgroundColor: '#E2E8F0',
  },
  memoLabel: { color: '#475569', fontSize: 10 },
  memoValue: { color: '#0F172A', fontSize: 12, fontWeight: '700' },
  missingQrBox: {
    margin: 18,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#93C5FD',
    backgroundColor: '#F0F9FF',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  missingQrTitle: { color: '#0F6CBD', fontSize: 14, fontWeight: '700' },
  missingQrSub: { color: '#475569', fontSize: 12, marginTop: 2 },
});
