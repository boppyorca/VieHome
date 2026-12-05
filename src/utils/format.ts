/**
 * Format Vietnamese Dong currency (e.g. 3.500.000 đ)
 */
export function formatVnd(amount: number | null | undefined, withSuffix = true): string {
  const safe = typeof amount === 'number' && Number.isFinite(amount) ? Math.round(amount) : 0;
  const sign = safe < 0 ? '-' : '';
  const absStr = Math.abs(safe)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return withSuffix ? `${sign}${absStr} đ` : `${sign}${absStr}`;
}

/**
 * Parse digits from user text input into integer number.
 */
export function parseNumericInput(raw: string): number {
  const digits = raw.replace(/[^\d]/g, '');
  if (!digits) return 0;
  return parseInt(digits, 10) || 0;
}

/**
 * Postel's Law money parser: accepts '3500000', '3.500.000', '3,5tr', '3.5tr', '3tr5', '500k' -> integer VND.
 */
export function parseVietnameseMoneyInput(raw: string): number {
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed) return 0;

  // Pattern: 3tr5, 3tr500, 12tr25
  const trMid = /^(\d+)\s*(?:tr|triệu|trieu)\s*(\d+)$/.exec(trimmed);
  if (trMid) {
    const whole = parseInt(trMid[1], 10) || 0;
    const fracStr = trMid[2];
    const divisor = Math.pow(10, fracStr.length);
    const frac = (parseInt(fracStr, 10) || 0) / divisor;
    return Math.round((whole + frac) * 1_000_000);
  }

  // Pattern: 3,5tr / 3.5tr / 3tr / 3,5 triệu
  const trEnd = /^(\d+(?:[.,]\d+)?)\s*(?:tr|triệu|trieu)$/.exec(trimmed);
  if (trEnd) {
    const val = parseFloat(trEnd[1].replace(',', '.'));
    return Number.isFinite(val) ? Math.round(val * 1_000_000) : 0;
  }

  // Pattern: 500k / 1.5k / 500 ngàn
  const kEnd = /^(\d+(?:[.,]\d+)?)\s*(?:k|nghìn|nghin|ngàn|ngan)$/.exec(trimmed);
  if (kEnd) {
    const val = parseFloat(kEnd[1].replace(',', '.'));
    return Number.isFinite(val) ? Math.round(val * 1_000) : 0;
  }

  return parseNumericInput(trimmed);
}

/**
 * Format YYYY-MM-DD to DD/MM/YYYY
 */
export function formatDateVi(isoDate: string | null | undefined): string {
  if (!isoDate) return '—';
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate);
  if (match) {
    return `${match[3]}/${match[2]}/${match[1]}`;
  }
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

/**
 * Format YYYY-MM to MM/YYYY
 */
export function formatMonthVi(yyyyMm: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(yyyyMm);
  if (!match) return yyyyMm;
  return `${match[2]}/${match[1]}`;
}

export type ContractBadgeStatus = 'valid' | 'expiring_soon' | 'expired' | 'none';

export function getContractStatus(
  contractUntil: string | null | undefined,
  now: Date = new Date()
): { status: ContractBadgeStatus; daysLeft: number | null; label: string } {
  if (!contractUntil) {
    return { status: 'none', daysLeft: null, label: 'Chưa đặt hạn HĐ' };
  }
  const end = new Date(`${contractUntil}T23:59:59`);
  if (Number.isNaN(end.getTime())) {
    return { status: 'none', daysLeft: null, label: contractUntil };
  }
  const diffMs = end.getTime() - now.getTime();
  const daysLeft = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  if (daysLeft < 0) {
    return { status: 'expired', daysLeft, label: `Hết HĐ (${formatDateVi(contractUntil)})` };
  }
  if (daysLeft <= 30) {
    return { status: 'expiring_soon', daysLeft, label: `Sắp Hết HĐ (còn ${daysLeft} ngày)` };
  }
  return { status: 'valid', daysLeft, label: `HĐ đến ${formatDateVi(contractUntil)}` };
}

/**
 * Compute default startDate, endDate, dueDate, cycleMonth, and cycleLabel for a given year/month.
 */
export function buildCycleDatesForMonth(
  year: number,
  month1Based: number,
  collectDay: number
): {
  cycleMonth: string;
  cycleLabel: string;
  startDate: string;
  endDate: string;
  dueDate: string;
} {
  const mm = String(month1Based).padStart(2, '0');
  const lastDay = new Date(year, month1Based, 0).getDate();
  const clampedCollect = Math.min(Math.max(1, collectDay || 5), lastDay);
  const ddCollect = String(clampedCollect).padStart(2, '0');
  const ddLast = String(lastDay).padStart(2, '0');
  return {
    cycleMonth: `${year}-${mm}`,
    cycleLabel: `${mm}/${year}`,
    startDate: `${year}-${mm}-01`,
    endDate: `${year}-${mm}-${ddLast}`,
    dueDate: `${year}-${mm}-${ddCollect}`,
  };
}

export function getNextYearMonth(cycleMonth: string): { year: number; month: number } {
  const match = /^(\d{4})-(\d{2})$/.exec(cycleMonth);
  if (!match) {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() + 1 };
  }
  let year = parseInt(match[1], 10);
  let month = parseInt(match[2], 10) + 1;
  if (month > 12) {
    month = 1;
    year += 1;
  }
  return { year, month };
}

export function generateId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}
