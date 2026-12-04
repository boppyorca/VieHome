import {
  AccountSettings,
  ElectricPricingMode,
  PricingTier,
  Room,
  RoomCycle,
  TierBreakdownLine,
  UtilityCalculationResult,
  WaterPricingMode,
} from '@/types/models';
import { formatVnd } from './format';

/**
 * Default EVN 5-tier (from 11/2026 — Decision 14/2025/QĐ-TTg retail structure)
 */
export const DEFAULT_EVN5_TIERS: PricingTier[] = [
  { tier: 1, label: '0–100 kWh', maxUnits: 100, rate: 2103 },
  { tier: 2, label: '101–200 kWh', maxUnits: 200, rate: 2524 },
  { tier: 3, label: '201–400 kWh', maxUnits: 400, rate: 3050 },
  { tier: 4, label: '401–700 kWh', maxUnits: 700, rate: 3870 },
  { tier: 5, label: '>700 kWh', maxUnits: null, rate: 4207 },
];

/**
 * Default EVN 6-tier (legacy prior to 11/2026)
 */
export const DEFAULT_EVN6_TIERS: PricingTier[] = [
  { tier: 1, label: '0–50 kWh', maxUnits: 50, rate: 1984 },
  { tier: 2, label: '51–100 kWh', maxUnits: 100, rate: 2050 },
  { tier: 3, label: '101–200 kWh', maxUnits: 200, rate: 2380 },
  { tier: 4, label: '201–300 kWh', maxUnits: 300, rate: 2998 },
  { tier: 5, label: '301–400 kWh', maxUnits: 400, rate: 3350 },
  { tier: 6, label: '>400 kWh', maxUnits: null, rate: 3460 },
];

/**
 * Default HCMC water tiers (per occupant per month)
 */
export const DEFAULT_HCMC_WATER_TIERS: PricingTier[] = [
  { tier: 1, label: '≤4 m³/người', maxUnits: 4, rate: 6700 },
  { tier: 2, label: '4–6 m³/người', maxUnits: 6, rate: 12900 },
  { tier: 3, label: '>6 m³/người', maxUnits: null, rate: 14400 },
];

/**
 * Default Hanoi water tiers (by room total m³)
 */
export const DEFAULT_HANOI_WATER_TIERS: PricingTier[] = [
  { tier: 1, label: '≤10 m³', maxUnits: 10, rate: 8500 },
  { tier: 2, label: '10–20 m³', maxUnits: 20, rate: 9900 },
  { tier: 3, label: '20–30 m³', maxUnits: 30, rate: 16000 },
  { tier: 4, label: '>30 m³', maxUnits: null, rate: 27000 },
];

function computeTieredBreakdown(
  usage: number,
  tiers: PricingTier[],
  multiplier = 1
): { total: number; breakdown: TierBreakdownLine[] } {
  if (usage <= 0) return { total: 0, breakdown: [] };
  const safeMult = Math.max(1, multiplier);
  let prevMax = 0;
  let remaining = usage;
  let total = 0;
  const breakdown: TierBreakdownLine[] = [];

  for (const t of tiers) {
    if (remaining <= 0) break;
    const scaledMax = t.maxUnits !== null ? t.maxUnits * safeMult : null;
    const capacity = scaledMax !== null ? Math.max(0, scaledMax - prevMax) : remaining;
    const volume = Math.min(remaining, capacity);
    if (volume > 0) {
      const amount = Math.round(volume * t.rate);
      total += amount;
      breakdown.push({
        tier: t.tier,
        rangeLabel: t.label,
        volume,
        rate: t.rate,
        amount,
      });
      remaining -= volume;
    }
    if (scaledMax !== null) {
      prevMax = scaledMax;
    }
  }
  return { total, breakdown };
}

export function getEffectiveElectricConfig(room: Room, account: AccountSettings): {
  mode: ElectricPricingMode;
  rate: number;
  tier3Rate: number;
  perCapita: boolean;
  evn5Tiers: PricingTier[];
  evn6Tiers: PricingTier[];
} {
  const mode = room.useCustomElectricPricing ? room.electricPricingOverride : account.electricPricing;
  const rate = room.useCustomElectricPricing && room.electricRateOverride > 0
    ? room.electricRateOverride
    : account.electricRate;
  const tier3Rate = room.useCustomElectricPricing && room.electricRateOverride > 0
    ? room.electricRateOverride
    : account.electricTier3Rate;
  return {
    mode,
    rate,
    tier3Rate,
    perCapita: account.electricPerCapita,
    evn5Tiers: account.evn5Tiers,
    evn6Tiers: account.evn6Tiers,
  };
}

export function getEffectiveWaterConfig(room: Room, account: AccountSettings): {
  mode: WaterPricingMode;
  rate: number;
  flatFee: number;
  hcmcTiers: PricingTier[];
  hanoiTiers: PricingTier[];
  drainagePercent: number;
  waterVatPercent: number;
  drainageVatPercent: number;
} {
  const mode = room.useCustomWaterPricing ? room.waterPricingOverride : account.waterPricing;
  const rate = room.useCustomWaterPricing && room.waterRateOverride > 0
    ? room.waterRateOverride
    : account.waterRate;
  const flatFee = room.useCustomWaterPricing && room.flatWaterFeeOverride > 0
    ? room.flatWaterFeeOverride
    : account.flatWaterFee;
  return {
    mode,
    rate,
    flatFee,
    hcmcTiers: account.hcmcWaterTiers,
    hanoiTiers: account.hanoiWaterTiers,
    drainagePercent: account.drainagePercent,
    waterVatPercent: account.waterVatPercent,
    drainageVatPercent: account.drainageVatPercent,
  };
}

export function calculateElectric(
  prevReading: number,
  currReading: number | null,
  residentsCount: number,
  room: Room,
  account: AccountSettings
): UtilityCalculationResult {
  if (currReading === null || currReading < prevReading) {
    return {
      usage: 0,
      baseCost: 0,
      drainageCost: 0,
      waterVatCost: 0,
      drainageVatCost: 0,
      totalCost: 0,
      summaryLabel: 'Chưa chốt điện kỳ này',
      breakdown: [],
    };
  }

  const usage = currReading - prevReading;
  const cfg = getEffectiveElectricConfig(room, account);
  const residents = Math.max(1, residentsCount || 1);

  if (cfg.mode === 'fixed') {
    const baseCost = Math.round(usage * cfg.rate);
    return {
      usage,
      baseCost,
      drainageCost: 0,
      waterVatCost: 0,
      drainageVatCost: 0,
      totalCost: baseCost,
      summaryLabel: `Điện ${usage} kWh × ${formatVnd(cfg.rate)}`,
      breakdown: [
        {
          tier: 1,
          rangeLabel: 'Đơn giá cố định',
          volume: usage,
          rate: cfg.rate,
          amount: baseCost,
        },
      ],
    };
  }

  if (cfg.mode === 'tier3') {
    const baseCost = Math.round(usage * cfg.tier3Rate);
    return {
      usage,
      baseCost,
      drainageCost: 0,
      waterVatCost: 0,
      drainageVatCost: 0,
      totalCost: baseCost,
      summaryLabel: `Điện toàn bộ theo bậc 3 · ${usage} kWh × ${formatVnd(cfg.tier3Rate)}`,
      breakdown: [
        {
          tier: 3,
          rangeLabel: 'Bậc 3',
          volume: usage,
          rate: cfg.tier3Rate,
          amount: baseCost,
        },
      ],
    };
  }

  const tiers = cfg.mode === 'tiered_evn5' ? cfg.evn5Tiers : cfg.evn6Tiers;
  const tierCount = cfg.mode === 'tiered_evn5' ? 5 : 6;
  // EVN per-capita norm: if perCapita enabled, scale limits by (residents / 4) or 1 per resident depending on setting;
  // in Phiếu Trọ: "Giá bậc thang theo đầu người nhân hạn mức với số người trong phòng" (each person scales norm when perCapita=true, default 1/4 household or 1x). Let's follow exact wording: multiply limit by residents when perCapita is enabled!
  const mult = cfg.perCapita ? residents : 1;
  const { total, breakdown } = computeTieredBreakdown(usage, tiers, mult);
  const suffix = cfg.perCapita ? ` (${residents} người)` : '';

  return {
    usage,
    baseCost: total,
    drainageCost: 0,
    waterVatCost: 0,
    drainageVatCost: 0,
    totalCost: total,
    summaryLabel: `Điện ${tierCount} bậc · ${usage} kWh${suffix}`,
    breakdown,
  };
}

export function calculateWater(
  prevReading: number,
  currReading: number | null,
  residentsCount: number,
  room: Room,
  account: AccountSettings
): UtilityCalculationResult {
  const cfg = getEffectiveWaterConfig(room, account);
  const residents = Math.max(1, residentsCount || 1);

  if (!room.trackWaterMeter || cfg.mode === 'flat') {
    const baseCost = room.trackWaterMeter || cfg.mode === 'flat' ? Math.round(cfg.flatFee) : 0;
    const drainageCost = Math.round((baseCost * cfg.drainagePercent) / 100);
    const waterVatCost = Math.round((baseCost * cfg.waterVatPercent) / 100);
    const drainageVatCost = Math.round((drainageCost * cfg.drainageVatPercent) / 100);
    const totalCost = baseCost + drainageCost + waterVatCost + drainageVatCost;
    return {
      usage: 0,
      baseCost,
      drainageCost,
      waterVatCost,
      drainageVatCost,
      totalCost,
      summaryLabel: baseCost > 0 ? `Nước khoán · ${formatVnd(baseCost)}/tháng` : 'Không tính nước',
      breakdown:
        baseCost > 0
          ? [{ tier: 1, rangeLabel: 'Khoán tháng', volume: 1, rate: baseCost, amount: baseCost }]
          : [],
    };
  }

  if (currReading === null || currReading < prevReading) {
    return {
      usage: 0,
      baseCost: 0,
      drainageCost: 0,
      waterVatCost: 0,
      drainageVatCost: 0,
      totalCost: 0,
      summaryLabel: 'Chưa chốt nước kỳ này',
      breakdown: [],
    };
  }

  const usage = currReading - prevReading;
  let baseCost = 0;
  let breakdown: TierBreakdownLine[] = [];
  let summaryLabel = '';

  if (cfg.mode === 'per_m3') {
    baseCost = Math.round(usage * cfg.rate);
    summaryLabel = `Nước ${usage} m³ × ${formatVnd(cfg.rate)}`;
    breakdown = [
      {
        tier: 1,
        rangeLabel: 'Đơn giá m³',
        volume: usage,
        rate: cfg.rate,
        amount: baseCost,
      },
    ];
  } else if (cfg.mode === 'tiered_hcmc') {
    const res = computeTieredBreakdown(usage, cfg.hcmcTiers, residents);
    baseCost = res.total;
    breakdown = res.breakdown;
    summaryLabel = `Nước theo đầu người ${usage} m³ (${residents} người)`;
  } else {
    const res = computeTieredBreakdown(usage, cfg.hanoiTiers, 1);
    baseCost = res.total;
    breakdown = res.breakdown;
    summaryLabel = `Nước bậc thang ${usage} m³`;
  }

  const drainageCost = Math.round((baseCost * cfg.drainagePercent) / 100);
  const waterVatCost = Math.round((baseCost * cfg.waterVatPercent) / 100);
  const drainageVatCost = Math.round((drainageCost * cfg.drainageVatPercent) / 100);
  const totalCost = baseCost + drainageCost + waterVatCost + drainageVatCost;

  return {
    usage,
    baseCost,
    drainageCost,
    waterVatCost,
    drainageVatCost,
    totalCost,
    summaryLabel,
    breakdown,
  };
}

export function isCycleMeterComplete(cycle: RoomCycle, room: Room, account: AccountSettings): boolean {
  const electricReady = cycle.currElectric !== null && cycle.currElectric >= cycle.prevElectric;
  const waterCfg = getEffectiveWaterConfig(room, account);
  const needsWaterMeter = room.trackWaterMeter && waterCfg.mode !== 'flat';
  const waterReady = !needsWaterMeter || (cycle.currWater !== null && cycle.currWater >= cycle.prevWater);
  return electricReady && waterReady;
}

export function recalculateCycle(
  cycle: RoomCycle,
  room: Room,
  account: AccountSettings
): RoomCycle {
  const elec = calculateElectric(
    cycle.prevElectric,
    cycle.currElectric,
    cycle.residentsCount,
    room,
    account
  );
  const water = calculateWater(
    cycle.prevWater,
    cycle.currWater,
    cycle.residentsCount,
    room,
    account
  );
  const extraFeesTotal = cycle.extraFees.reduce((sum, f) => sum + (f.amount || 0), 0);
  const subtotal =
    cycle.rent +
    elec.totalCost +
    water.totalCost +
    extraFeesTotal +
    cycle.priorDebt -
    (cycle.discount || 0);
  const totalAmount = Math.max(0, Math.round(subtotal));

  return {
    ...cycle,
    extraFeesTotal,
    electricCost: elec.totalCost,
    electricSummary: elec.summaryLabel,
    electricBreakdown: elec.breakdown,
    waterCost: water.totalCost,
    waterDrainageCost: water.drainageCost,
    waterVatCost: water.waterVatCost + water.drainageVatCost,
    waterSummary: water.summaryLabel,
    waterBreakdown: water.breakdown,
    totalAmount,
  };
}

export function formatPricingSummaryVi(account: AccountSettings): string {
  const elecText =
    account.electricPricing === 'fixed'
      ? `Điện ${formatVnd(account.electricRate)}/kWh`
      : account.electricPricing === 'tiered_evn5'
      ? 'Điện EVN 5 bậc'
      : account.electricPricing === 'tiered_evn6'
      ? 'Điện EVN 6 bậc'
      : `Điện bậc 3 (${formatVnd(account.electricTier3Rate)}/kWh)`;

  const waterText =
    account.waterPricing === 'per_m3'
      ? `Nước ${formatVnd(account.waterRate)}/m³`
      : account.waterPricing === 'flat'
      ? `Nước khoán ${formatVnd(account.flatWaterFee)}/tháng`
      : account.waterPricing === 'tiered_hcmc'
      ? 'Nước bậc thang TP.HCM'
      : 'Nước bậc thang Hà Nội';

  return `${elecText} · ${waterText}`;
}
