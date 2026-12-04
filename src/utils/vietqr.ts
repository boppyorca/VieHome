import { AccountSettings, BankConfig, House, Room, RoomCycle } from '@/types/models';
import { findBankByBin } from '@/constants/banks';
import { formatVnd } from './format';

/**
 * Remove Vietnamese diacritics and strip characters disallowed in Napas VietQR addInfo.
 */
export function sanitizeVietQrAddInfo(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9 \-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 50);
}

/**
 * Resolve effective payout bank for a room's house (house override or account default).
 */
export function resolvePayoutBank(
  house: House | undefined | null,
  account: AccountSettings
): BankConfig | null {
  if (
    house &&
    house.useCustomBank &&
    house.bankOverride.bankBin &&
    house.bankOverride.bankAccountNumber.trim()
  ) {
    return house.bankOverride;
  }
  if (account.bank.bankBin && account.bank.bankAccountNumber.trim()) {
    return account.bank;
  }
  return null;
}

export function buildTransferContent(room: Room, cycle: RoomCycle): string {
  return sanitizeVietQrAddInfo(`Tien phong ${room.roomCode} T${cycle.cycleLabel.replace('/', ' ')}`);
}

/**
 * Build img.vietqr.io URL matching Phiếu Trọ's `buildVietQrImageUrl`.
 */
export function buildVietQrImageUrl(params: {
  bankBin: string;
  accountNumber: string;
  accountName?: string;
  amount: number;
  addInfo: string;
}): string | null {
  const bin = params.bankBin.trim();
  const acc = params.accountNumber.replace(/\s+/g, '');
  if (!bin || !acc) return null;

  const query = new URLSearchParams();
  if (params.amount > 0) {
    query.set('amount', String(Math.round(params.amount)));
  }
  const cleanInfo = sanitizeVietQrAddInfo(params.addInfo);
  if (cleanInfo) {
    query.set('addInfo', cleanInfo);
  }
  if (params.accountName?.trim()) {
    query.set('accountName', sanitizeVietQrAddInfo(params.accountName.toUpperCase()));
  }
  return `https://img.vietqr.io/image/${encodeURIComponent(bin)}-${encodeURIComponent(
    acc
  )}-compact2.png?${query.toString()}`;
}

/**
 * Build formatted plain-text invoice message ready to paste/send via Zalo.
 */
export function buildInvoiceZaloMessage(params: {
  houseName: string;
  room: Room;
  cycle: RoomCycle;
  bank: BankConfig | null;
}): string {
  const { houseName, room, cycle, bank } = params;
  const remaining = Math.max(0, cycle.totalAmount - cycle.paidAmount);
  const lines: string[] = [];

  lines.push(`PHIẾU BÁO TIỀN PHÒNG ${room.roomCode} — KỲ ${cycle.cycleLabel}`);
  if (houseName) lines.push(`Nhà trọ: ${houseName}`);
  if (cycle.tenantName) lines.push(`Khách thuê: ${cycle.tenantName}`);
  lines.push('------------------------------');
  lines.push(`• Tiền phòng: ${formatVnd(cycle.rent)}`);

  if (cycle.currElectric !== null) {
    const eUsage = cycle.currElectric - cycle.prevElectric;
    lines.push(
      `• Điện: ${cycle.prevElectric} → ${cycle.currElectric} (${eUsage} kWh) = ${formatVnd(
        cycle.electricCost
      )}`
    );
  }
  if (cycle.trackWaterMeter && cycle.currWater !== null) {
    const wUsage = cycle.currWater - cycle.prevWater;
    lines.push(
      `• Nước: ${cycle.prevWater} → ${cycle.currWater} (${wUsage} m³) = ${formatVnd(cycle.waterCost)}`
    );
  } else if (cycle.waterCost > 0) {
    lines.push(`• Nước khoán: ${formatVnd(cycle.waterCost)}`);
  }

  for (const fee of cycle.extraFees) {
    if (fee.amount > 0) {
      lines.push(`• ${fee.label}: ${formatVnd(fee.amount)}`);
    }
  }
  if (cycle.priorDebt > 0) {
    lines.push(`• Nợ kỳ trước: ${formatVnd(cycle.priorDebt)}`);
  }
  if (cycle.discount > 0) {
    lines.push(`• Giảm giá: -${formatVnd(cycle.discount)}`);
  }

  lines.push('------------------------------');
  lines.push(`TỔNG CỘNG: ${formatVnd(cycle.totalAmount)}`);
  if (cycle.paidAmount > 0) {
    lines.push(`Đã thanh toán: ${formatVnd(cycle.paidAmount)}`);
    lines.push(`CÒN PHẢI THU: ${formatVnd(remaining)}`);
  }

  if (bank) {
    const bankMeta = findBankByBin(bank.bankBin);
    const addInfo = buildTransferContent(room, cycle);
    lines.push('------------------------------');
    lines.push(`Ngân hàng: ${bankMeta ? bankMeta.shortName : bank.bankBin}`);
    lines.push(`STK: ${bank.bankAccountNumber}`);
    if (bank.bankAccountName) {
      lines.push(`Chủ TK: ${bank.bankAccountName.toUpperCase()}`);
    }
    lines.push(`Nội dung CK: ${addInfo}`);
  }

  return lines.join('\n');
}
