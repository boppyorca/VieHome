export type LanguageCode = 'vi' | 'en';
export type ThemePreference = 'system' | 'light' | 'dark';

export type ElectricPricingMode =
  | 'fixed'       // Cố định giá từng kWh
  | 'tiered_evn5' // Bậc thang 5 bậc (EVN từ 11/2026)
  | 'tiered_evn6' // Bậc thang 6 bậc (cũ trước 11/2026)
  | 'tier3';      // Toàn bộ theo bậc 3

export type WaterPricingMode =
  | 'per_m3'       // Đồng hồ × giá từng m³
  | 'tiered_hcmc'  // Bậc thang TP.HCM (theo đầu người)
  | 'tiered_hanoi' // Bậc thang Hà Nội (theo m³)
  | 'flat';        // Nước khoán (đ/tháng)

export interface PricingTier {
  tier: number;
  label: string;
  /** Upper bound of this tier (null = infinity). For per-capita modes, scaled by residents if perCapita is true. */
  maxUnits: number | null;
  rate: number;
}

export interface BankConfig {
  bankBin: string;
  bankAccountNumber: string;
  bankAccountName: string;
}

export interface NotificationPreferences {
  enabled: boolean;
  hour: number;
  minute: number;
  meterReminder: boolean;
  collectReminder: boolean;
  contractReminder: boolean;
}

export interface AccountSettings {
  displayName: string;
  email: string;
  zaloPhone: string;
  language: LanguageCode;
  theme: ThemePreference;
  hasCompletedSetup: boolean;
  skipDemoSeed: boolean;
  isPro: boolean;
  trialEndsAt: string; // ISO date (3 months from first sign-in)

  // Default payout bank
  bank: BankConfig;

  // Default electric pricing
  electricPricing: ElectricPricingMode;
  electricRate: number; // default fixed rate (e.g. 3500 đ/kWh)
  electricTier3Rate: number; // rate when mode === 'tier3'
  electricPerCapita: boolean; // scale tier limits by occupants
  evn5Tiers: PricingTier[];
  evn6Tiers: PricingTier[];

  // Default water pricing
  waterPricing: WaterPricingMode;
  waterRate: number; // default per m³ (e.g. 15000 đ/m³)
  flatWaterFee: number; // default flat monthly fee (e.g. 100000 đ/tháng)
  hcmcWaterTiers: PricingTier[];
  hanoiWaterTiers: PricingTier[];
  drainagePercent: number; // % Thoát nước trên tiền nước
  waterVatPercent: number; // % VAT nước
  drainageVatPercent: number; // % VAT thoát nước

  notifications: NotificationPreferences;
}

export interface House {
  id: string;
  name: string;
  address: string;
  archived: boolean;
  useCustomBank: boolean;
  bankOverride: BankConfig;
  createdAt: string;
}

export interface ExtraFeeItem {
  id: string;
  label: string; // e.g., Rác, Wifi, Gửi xe
  amount: number;
}

export type RoomStatus = 'occupied' | 'vacant' | 'archived';

export interface Room {
  id: string;
  houseId: string | null;
  roomCode: string;
  floor: number;
  photoUri: string | null;
  notes: string;
  status: RoomStatus;

  // Tenant & Contract
  tenantName: string;
  tenantPhone: string;
  residentsCount: number;
  contractUntil: string | null; // YYYY-MM-DD
  deposit: number;
  depositReturnedAt: string | null;

  // Rent & Fees
  rent: number;
  extraFees: ExtraFeeItem[]; // Rác, wifi, xe...
  discount: number;

  // Schedule & Baseline meters
  meterDay: number; // 1..31 (31 = end of month)
  collectDay: number; // 1..31
  prevElectric: number;
  prevWater: number;
  trackWaterMeter: boolean;

  // Optional room-level pricing overrides
  useCustomElectricPricing: boolean;
  electricPricingOverride: ElectricPricingMode;
  electricRateOverride: number;

  useCustomWaterPricing: boolean;
  waterPricingOverride: WaterPricingMode;
  waterRateOverride: number;
  flatWaterFeeOverride: number;

  createdAt: string;
  updatedAt: string;
}

export interface TierBreakdownLine {
  tier: number;
  rangeLabel: string;
  volume: number;
  rate: number;
  amount: number;
}

export interface UtilityCalculationResult {
  usage: number;
  baseCost: number;
  drainageCost: number;
  waterVatCost: number;
  drainageVatCost: number;
  totalCost: number;
  summaryLabel: string;
  breakdown: TierBreakdownLine[];
}

export type CycleStatus =
  | 'open'    // Kỳ đang mở (có thể chưa chốt hoặc đã chốt đủ chỉ số)
  | 'closed'; // Kỳ đã đóng (khi mở kỳ tiếp hoặc trả phòng)

export interface RoomCycle {
  id: string;
  roomId: string;
  cycleMonth: string; // YYYY-MM
  cycleLabel: string; // e.g., "12/2026" hoặc "01/12 – 31/12/2026"
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  dueDate: string;   // YYYY-MM-DD

  // Snapshot of tenant & fees
  tenantName: string;
  tenantPhone: string;
  residentsCount: number;
  rent: number;
  extraFees: ExtraFeeItem[];
  extraFeesTotal: number;
  discount: number;
  priorDebt: number;

  // Electric meter
  prevElectric: number;
  currElectric: number | null;
  electricPhotoUri: string | null;
  electricReadAt: string | null;
  electricCost: number;
  electricSummary: string;
  electricBreakdown: TierBreakdownLine[];

  // Water meter
  trackWaterMeter: boolean;
  prevWater: number;
  currWater: number | null;
  waterPhotoUri: string | null;
  waterReadAt: string | null;
  waterCost: number;
  waterDrainageCost: number;
  waterVatCost: number;
  waterSummary: string;
  waterBreakdown: TierBreakdownLine[];

  // Totals & Collection
  totalAmount: number;
  paidAmount: number;
  paidAt: string | null;
  invoiceSent: boolean;
  invoiceSentAt: string | null;
  status: CycleStatus;
  vacatedAt: string | null;
  notes: string;
  publicToken?: string;
  paymentCode?: string;
  electricPhotoUrl?: string | null;
  waterPhotoUrl?: string | null;
}

export type PaymentSource = 'manual' | 'sepay' | 'unmatched_assigned';

export interface PaymentEntry {
  id: string;
  cycleId: string;
  roomId: string;
  amount: number;
  source: PaymentSource;
  sepayTxId: number | null;
  referenceCode: string | null;
  note: string;
  paidAt: string;
  createdAt: string;
}

export interface UnmatchedTransfer {
  id: string;
  sepayTxId: number;
  amount: number;
  content: string;
  gateway: string;
  accountNumber: string;
  transactionDate: string;
  referenceCode: string | null;
  assignedCycleId: string | null;
  assignedAt: string | null;
  dismissed: boolean;
}

export type OutboxOpType =
  | 'upsert_profile'
  | 'upsert_house'
  | 'delete_house'
  | 'upsert_room'
  | 'delete_room'
  | 'upsert_cycle'
  | 'open_next_cycle'
  | 'batch_open_next_cycles'
  | 'add_payment_entry'
  | 'assign_unmatched_transfer'
  | 'dismiss_unmatched_transfer';

export type OutboxItemStatus = 'pending' | 'syncing' | 'rejected';

export interface OutboxMutation {
  id: string;
  opType: OutboxOpType;
  payload: Record<string, unknown>;
  status: OutboxItemStatus;
  attempts: number;
  lastError: string | null;
  createdAt: string;
}

export interface PublicInvoiceData {
  cycleId: string;
  roomCode: string;
  houseName: string;
  cycleLabel: string;
  startDate: string;
  endDate: string;
  dueDate: string;
  tenantName: string;
  rent: number;
  extraFees: ExtraFeeItem[];
  extraFeesTotal: number;
  discount: number;
  priorDebt: number;
  prevElectric: number;
  currElectric: number | null;
  electricCost: number;
  electricSummary: string;
  electricBreakdown: TierBreakdownLine[];
  trackWaterMeter: boolean;
  prevWater: number;
  currWater: number | null;
  waterCost: number;
  waterDrainageCost: number;
  waterVatCost: number;
  waterSummary: string;
  waterBreakdown: TierBreakdownLine[];
  totalAmount: number;
  paidAmount: number;
  paidAt: string | null;
  status: CycleStatus;
  paymentCode: string | null;
  bank: BankConfig;
  landlordZaloPhone: string;
}

export interface FeedbackSubmission {
  id: string;
  topic: 'bug' | 'feature' | 'other';
  content: string;
  createdAt: string;
}

export interface AppDatabaseState {
  version: number;
  account: AccountSettings;
  houses: House[];
  rooms: Room[];
  cycles: RoomCycle[];
  paymentEntries?: PaymentEntry[];
  unmatchedTransfers?: UnmatchedTransfer[];
  feedbacks: FeedbackSubmission[];
  pendingSyncCount: number;
  lastSyncedAt: string | null;
}
