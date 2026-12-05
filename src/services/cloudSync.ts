import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  AccountSettings,
  AppDatabaseState,
  BankConfig,
  ExtraFeeItem,
  House,
  PaymentEntry,
  PaymentSource,
  Room,
  RoomCycle,
  RoomStatus,
  TierBreakdownLine,
  UnmatchedTransfer,
} from '@/types/models';
import { createDefaultAccountSettings } from '@/utils/demoSeed';

export interface CloudSnapshot {
  hasCloudData: boolean;
  account: AccountSettings | null;
  houses: House[];
  rooms: Room[];
  cycles: RoomCycle[];
  paymentEntries: PaymentEntry[];
  unmatchedTransfers: UnmatchedTransfer[];
}

type JsonRecord = Record<string, unknown>;

function asRecord(val: unknown): JsonRecord {
  if (val !== null && typeof val === 'object' && !Array.isArray(val)) {
    return val as JsonRecord;
  }
  return {};
}

function asString(val: unknown, fallback = ''): string {
  return typeof val === 'string' ? val : fallback;
}

function asNullableString(val: unknown): string | null {
  return typeof val === 'string' ? val : null;
}

function asNumber(val: unknown, fallback = 0): number {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string' && val.trim() !== '') {
    const parsed = Number(val);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

function asNullableNumber(val: unknown): number | null {
  if (val === null || val === undefined) return null;
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string' && val.trim() !== '') {
    const parsed = Number(val);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function asBoolean(val: unknown, fallback = false): boolean {
  return typeof val === 'boolean' ? val : fallback;
}

function asExtraFees(val: unknown): ExtraFeeItem[] {
  if (!Array.isArray(val)) return [];
  const items: ExtraFeeItem[] = [];
  for (const item of val) {
    const rec = asRecord(item);
    items.push({
      id: asString(rec.id, ''),
      label: asString(rec.label, ''),
      amount: asNumber(rec.amount, 0),
    });
  }
  return items;
}

function asBreakdown(val: unknown): TierBreakdownLine[] {
  if (!Array.isArray(val)) return [];
  const items: TierBreakdownLine[] = [];
  for (const item of val) {
    const rec = asRecord(item);
    items.push({
      tier: asNumber(rec.tier, 1),
      rangeLabel: asString(rec.rangeLabel, ''),
      volume: asNumber(rec.volume, 0),
      rate: asNumber(rec.rate, 0),
      amount: asNumber(rec.amount, 0),
    });
  }
  return items;
}

function asBankConfig(val: unknown): BankConfig {
  const rec = asRecord(val);
  return {
    bankBin: asString(rec.bankBin, ''),
    bankAccountNumber: asString(rec.bankAccountNumber, ''),
    bankAccountName: asString(rec.bankAccountName, ''),
  };
}

function asRoomStatus(val: unknown): RoomStatus {
  if (val === 'vacant' || val === 'archived') return val;
  return 'occupied';
}

function asElectricPricingMode(val: unknown): Room['electricPricingOverride'] {
  if (val === 'tiered_evn5' || val === 'tiered_evn6' || val === 'tier3') return val;
  return 'fixed';
}

function asWaterPricingMode(val: unknown): Room['waterPricingOverride'] {
  if (val === 'tiered_hcmc' || val === 'tiered_hanoi' || val === 'flat') return val;
  return 'per_m3';
}

function asPaymentSource(val: unknown): PaymentSource {
  if (val === 'sepay' || val === 'unmatched_assigned') return val;
  return 'manual';
}

export function mapHouseRow(row: JsonRecord): House {
  return {
    id: asString(row.id),
    name: asString(row.name),
    address: asString(row.address),
    archived: asBoolean(row.archived),
    useCustomBank: asBoolean(row.use_custom_bank),
    bankOverride: asBankConfig(row.bank_override),
    createdAt: asString(row.created_at, new Date().toISOString()),
  };
}

export function mapRoomRow(row: JsonRecord): Room {
  return {
    id: asString(row.id),
    houseId: asNullableString(row.house_id),
    roomCode: asString(row.room_code),
    floor: asNumber(row.floor, 1),
    photoUri: asNullableString(row.photo_uri),
    notes: asString(row.notes),
    status: asRoomStatus(row.status),
    tenantName: asString(row.tenant_name),
    tenantPhone: asString(row.tenant_phone),
    residentsCount: asNumber(row.residents_count, 1),
    contractUntil: asNullableString(row.contract_until),
    deposit: asNumber(row.deposit, 0),
    depositReturnedAt: asNullableString(row.deposit_returned_at),
    rent: asNumber(row.rent, 0),
    extraFees: asExtraFees(row.extra_fees),
    discount: asNumber(row.discount, 0),
    meterDay: asNumber(row.meter_day, 31),
    collectDay: asNumber(row.collect_day, 5),
    prevElectric: asNumber(row.prev_electric, 0),
    prevWater: asNumber(row.prev_water, 0),
    trackWaterMeter: asBoolean(row.track_water_meter, true),
    useCustomElectricPricing: asBoolean(row.use_custom_electric_pricing),
    electricPricingOverride: asElectricPricingMode(row.electric_pricing_override),
    electricRateOverride: asNumber(row.electric_rate_override, 3500),
    useCustomWaterPricing: asBoolean(row.use_custom_water_pricing),
    waterPricingOverride: asWaterPricingMode(row.water_pricing_override),
    waterRateOverride: asNumber(row.water_rate_override, 15000),
    flatWaterFeeOverride: asNumber(row.flat_water_fee_override, 100000),
    createdAt: asString(row.created_at, new Date().toISOString()),
    updatedAt: asString(row.updated_at, new Date().toISOString()),
  };
}

export function mapCycleRow(row: JsonRecord): RoomCycle {
  return {
    id: asString(row.id),
    roomId: asString(row.room_id),
    cycleMonth: asString(row.cycle_month),
    cycleLabel: asString(row.cycle_label),
    startDate: asString(row.start_date),
    endDate: asString(row.end_date),
    dueDate: asString(row.due_date),
    tenantName: asString(row.tenant_name),
    tenantPhone: asString(row.tenant_phone),
    residentsCount: asNumber(row.residents_count, 1),
    rent: asNumber(row.rent, 0),
    extraFees: asExtraFees(row.extra_fees),
    extraFeesTotal: asNumber(row.extra_fees_total, 0),
    discount: asNumber(row.discount, 0),
    priorDebt: asNumber(row.prior_debt, 0),
    prevElectric: asNumber(row.prev_electric, 0),
    currElectric: asNullableNumber(row.curr_electric),
    electricPhotoUri: asNullableString(row.electric_photo_uri),
    electricReadAt: asNullableString(row.electric_read_at),
    electricCost: asNumber(row.electric_cost, 0),
    electricSummary: asString(row.electric_summary),
    electricBreakdown: asBreakdown(row.electric_breakdown),
    trackWaterMeter: asBoolean(row.track_water_meter, true),
    prevWater: asNumber(row.prev_water, 0),
    currWater: asNullableNumber(row.curr_water),
    waterPhotoUri: asNullableString(row.water_photo_uri),
    waterReadAt: asNullableString(row.water_read_at),
    waterCost: asNumber(row.water_cost, 0),
    waterDrainageCost: asNumber(row.water_drainage_cost, 0),
    waterVatCost: asNumber(row.water_vat_cost, 0),
    waterSummary: asString(row.water_summary),
    waterBreakdown: asBreakdown(row.water_breakdown),
    totalAmount: asNumber(row.total_amount, 0),
    paidAmount: asNumber(row.paid_amount, 0),
    paidAt: asNullableString(row.paid_at),
    invoiceSent: asBoolean(row.invoice_sent),
    invoiceSentAt: asNullableString(row.invoice_sent_at),
    status: row.status === 'closed' ? 'closed' : 'open',
    vacatedAt: asNullableString(row.vacated_at),
    notes: asString(row.notes),
    publicToken: asNullableString(row.public_token) ?? undefined,
    paymentCode: asNullableString(row.payment_code) ?? undefined,
  };
}

export function mapPaymentEntryRow(row: JsonRecord): PaymentEntry {
  return {
    id: asString(row.id),
    cycleId: asString(row.cycle_id),
    roomId: asString(row.room_id),
    amount: asNumber(row.amount, 0),
    source: asPaymentSource(row.source),
    sepayTxId: asNullableNumber(row.sepay_tx_id),
    referenceCode: asNullableString(row.reference_code),
    note: asString(row.note),
    paidAt: asString(row.paid_at, new Date().toISOString()),
    createdAt: asString(row.created_at, new Date().toISOString()),
  };
}

export function mapUnmatchedTransferRow(row: JsonRecord): UnmatchedTransfer {
  return {
    id: asString(row.id),
    sepayTxId: asNumber(row.sepay_tx_id, 0),
    amount: asNumber(row.amount, 0),
    content: asString(row.content),
    gateway: asString(row.gateway),
    accountNumber: asString(row.account_number),
    transactionDate: asString(row.transaction_date, new Date().toISOString()),
    referenceCode: asNullableString(row.reference_code),
    assignedCycleId: asNullableString(row.assigned_cycle_id),
    assignedAt: asNullableString(row.assigned_at),
    dismissed: asBoolean(row.dismissed),
  };
}

export function serializeHouseRow(house: House, userId: string): JsonRecord {
  return {
    id: house.id,
    user_id: userId,
    name: house.name,
    address: house.address,
    archived: house.archived,
    use_custom_bank: house.useCustomBank,
    bank_override: house.bankOverride,
    created_at: house.createdAt,
  };
}

export function serializeRoomRow(room: Room, userId: string): JsonRecord {
  return {
    id: room.id,
    user_id: userId,
    house_id: room.houseId,
    room_code: room.roomCode,
    floor: room.floor,
    photo_uri: room.photoUri,
    notes: room.notes,
    status: room.status,
    tenant_name: room.tenantName,
    tenant_phone: room.tenantPhone,
    residents_count: room.residentsCount,
    contract_until: room.contractUntil,
    deposit: room.deposit,
    deposit_returned_at: room.depositReturnedAt,
    rent: room.rent,
    extra_fees: room.extraFees,
    discount: room.discount,
    meter_day: room.meterDay,
    collect_day: room.collectDay,
    prev_electric: room.prevElectric,
    prev_water: room.prevWater,
    track_water_meter: room.trackWaterMeter,
    use_custom_electric_pricing: room.useCustomElectricPricing,
    electric_pricing_override: room.electricPricingOverride,
    electric_rate_override: room.electricRateOverride,
    use_custom_water_pricing: room.useCustomWaterPricing,
    water_pricing_override: room.waterPricingOverride,
    water_rate_override: room.waterRateOverride,
    flat_water_fee_override: room.flatWaterFeeOverride,
    created_at: room.createdAt,
    updated_at: room.updatedAt,
  };
}

export function serializeCycleRow(cycle: RoomCycle, userId: string): JsonRecord {
  const row: JsonRecord = {
    id: cycle.id,
    user_id: userId,
    room_id: cycle.roomId,
    cycle_month: cycle.cycleMonth,
    cycle_label: cycle.cycleLabel,
    start_date: cycle.startDate,
    end_date: cycle.endDate,
    due_date: cycle.dueDate,
    tenant_name: cycle.tenantName,
    tenant_phone: cycle.tenantPhone,
    residents_count: cycle.residentsCount,
    rent: cycle.rent,
    extra_fees: cycle.extraFees,
    extra_fees_total: cycle.extraFeesTotal,
    discount: cycle.discount,
    prior_debt: cycle.priorDebt,
    prev_electric: cycle.prevElectric,
    curr_electric: cycle.currElectric,
    electric_photo_uri: cycle.electricPhotoUri,
    electric_read_at: cycle.electricReadAt,
    electric_cost: cycle.electricCost,
    electric_summary: cycle.electricSummary,
    electric_breakdown: cycle.electricBreakdown,
    track_water_meter: cycle.trackWaterMeter,
    prev_water: cycle.prevWater,
    curr_water: cycle.currWater,
    water_photo_uri: cycle.waterPhotoUri,
    water_read_at: cycle.waterReadAt,
    water_cost: cycle.waterCost,
    water_drainage_cost: cycle.waterDrainageCost,
    water_vat_cost: cycle.waterVatCost,
    water_summary: cycle.waterSummary,
    water_breakdown: cycle.waterBreakdown,
    total_amount: cycle.totalAmount,
    paid_amount: cycle.paidAmount,
    paid_at: cycle.paidAt,
    invoice_sent: cycle.invoiceSent,
    invoice_sent_at: cycle.invoiceSentAt,
    status: cycle.status,
    vacated_at: cycle.vacatedAt,
    notes: cycle.notes,
  };
  if (cycle.publicToken) row.public_token = cycle.publicToken;
  if (cycle.paymentCode) row.payment_code = cycle.paymentCode;
  return row;
}

export async function fetchCloudSnapshot(
  client: SupabaseClient,
  userId: string
): Promise<CloudSnapshot> {
  const [profileRes, housesRes, roomsRes, cyclesRes, paymentsRes, unmatchedRes] =
    await Promise.all([
      client.from('landlord_profiles').select('settings').eq('user_id', userId).maybeSingle(),
      client.from('houses').select('*').eq('user_id', userId).order('created_at', { ascending: true }),
      client.from('rooms').select('*').eq('user_id', userId).order('room_code', { ascending: true }),
      client.from('room_cycles').select('*').eq('user_id', userId).order('start_date', { ascending: false }),
      client.from('payment_entries').select('*').eq('user_id', userId).order('paid_at', { ascending: false }),
      client
        .from('unmatched_bank_transfers')
        .select('*')
        .eq('user_id', userId)
        .eq('dismissed', false)
        .is('assigned_cycle_id', null)
        .order('transaction_date', { ascending: false }),
    ]);

  if (profileRes.error) throw profileRes.error;
  if (housesRes.error) throw housesRes.error;
  if (roomsRes.error) throw roomsRes.error;
  if (cyclesRes.error) throw cyclesRes.error;
  if (paymentsRes.error) throw paymentsRes.error;
  if (unmatchedRes.error) throw unmatchedRes.error;

  const houses = (housesRes.data ?? []).map((r) => mapHouseRow(asRecord(r)));
  const rooms = (roomsRes.data ?? []).map((r) => mapRoomRow(asRecord(r)));
  const cycles = (cyclesRes.data ?? []).map((r) => mapCycleRow(asRecord(r)));
  const paymentEntries = (paymentsRes.data ?? []).map((r) => mapPaymentEntryRow(asRecord(r)));
  const unmatchedTransfers = (unmatchedRes.data ?? []).map((r) =>
    mapUnmatchedTransferRow(asRecord(r))
  );

  let account: AccountSettings | null = null;
  if (profileRes.data) {
    const rawSettings = asRecord(profileRes.data.settings);
    if (Object.keys(rawSettings).length > 0) {
      account = {
        ...createDefaultAccountSettings(),
        ...(rawSettings as Partial<AccountSettings>),
        hasCompletedSetup: true,
        skipDemoSeed: true,
      };
    }
  }

  const hasCloudData =
    account !== null || houses.length > 0 || rooms.length > 0 || cycles.length > 0;

  return {
    hasCloudData,
    account,
    houses,
    rooms,
    cycles,
    paymentEntries,
    unmatchedTransfers,
  };
}

export async function pushLocalStateToCloud(
  client: SupabaseClient,
  userId: string,
  state: AppDatabaseState
): Promise<void> {
  const { error: profileError } = await client.from('landlord_profiles').upsert(
    {
      user_id: userId,
      settings: state.account,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' }
  );
  if (profileError) throw profileError;

  if (state.houses.length > 0) {
    const { error } = await client
      .from('houses')
      .upsert(state.houses.map((h) => serializeHouseRow(h, userId)), { onConflict: 'id' });
    if (error) throw error;
  }

  if (state.rooms.length > 0) {
    const { error } = await client
      .from('rooms')
      .upsert(state.rooms.map((r) => serializeRoomRow(r, userId)), { onConflict: 'id' });
    if (error) throw error;
  }

  if (state.cycles.length > 0) {
    const { error } = await client
      .from('room_cycles')
      .upsert(state.cycles.map((c) => serializeCycleRow(c, userId)), { onConflict: 'id' });
    if (error) throw error;
  }
}
