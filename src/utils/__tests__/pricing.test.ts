import { describe, expect, it } from 'vitest';
import {
  calculateElectric,
  calculateWater,
  isCycleMeterComplete,
  recalculateCycle,
} from '@/utils/pricing';
import { createDefaultAccountSettings } from '@/utils/demoSeed';
import { Room, RoomCycle } from '@/types/models';

function makeDummyRoom(overrides: Partial<Room> = {}): Room {
  return {
    id: 'r1',
    houseId: 'h1',
    roomCode: 'P101',
    floor: 1,
    photoUri: null,
    notes: '',
    status: 'occupied',
    tenantName: 'anh Sơn',
    tenantPhone: '0901234101',
    residentsCount: 2,
    contractUntil: '2027-12-31',
    deposit: 3000000,
    depositReturnedAt: null,
    rent: 3000000,
    extraFees: [{ id: 'f1', label: 'Rác & Wifi', amount: 100000 }],
    discount: 0,
    meterDay: 28,
    collectDay: 5,
    prevElectric: 1000,
    prevWater: 50,
    trackWaterMeter: true,
    useCustomElectricPricing: false,
    electricPricingOverride: 'fixed',
    electricRateOverride: 3500,
    useCustomWaterPricing: false,
    waterPricingOverride: 'per_m3',
    waterRateOverride: 18000,
    flatWaterFeeOverride: 100000,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('pricing engine', () => {
  it('computes fixed electric & per_m3 water accurately', () => {
    const acc = createDefaultAccountSettings();
    const room = makeDummyRoom();

    const elec = calculateElectric(1000, 1120, 2, room, acc);
    expect(elec.usage).toBe(120);
    expect(elec.totalCost).toBe(120 * 3500);

    const water = calculateWater(50, 58, 2, room, acc);
    expect(water.usage).toBe(8);
    expect(water.totalCost).toBe(8 * 18000);
  });

  it('computes EVN 5-tier & HCMC per-capita water tiers', () => {
    const acc = {
      ...createDefaultAccountSettings(),
      electricPricing: 'tiered_evn5' as const,
      waterPricing: 'tiered_hcmc' as const,
      drainagePercent: 10,
      waterVatPercent: 5,
    };
    const room = makeDummyRoom({ residentsCount: 2 });

    // 250 kWh across tier 1 (100*2103), tier 2 (100*2524), tier 3 (50*3050)
    const elec = calculateElectric(0, 250, 2, room, acc);
    expect(elec.totalCost).toBe(100 * 2103 + 100 * 2524 + 50 * 3050);
    expect(elec.breakdown).toHaveLength(3);

    // 10 m³ for 2 occupants: tier 1 cap = 4*2 = 8 m³ @ 6700, tier 2 cap = 2*2 = 4 m³ -> 2 m³ @ 12900
    const water = calculateWater(0, 10, 2, room, acc);
    const expectedBase = 8 * 6700 + 2 * 12900; // 79,400
    expect(water.baseCost).toBe(expectedBase);
    expect(water.drainageCost).toBe(Math.round(expectedBase * 0.1));
    expect(water.waterVatCost).toBe(Math.round(expectedBase * 0.05));
  });

  it('recalculates RoomCycle with priorDebt and discount and checks meter completeness', () => {
    const acc = createDefaultAccountSettings();
    const room = makeDummyRoom();
    const rawCycle: RoomCycle = {
      id: 'c1',
      roomId: 'r1',
      cycleMonth: '2026-12',
      cycleLabel: '12/2026',
      startDate: '2026-12-01',
      endDate: '2026-12-31',
      dueDate: '2026-12-05',
      tenantName: 'anh Sơn',
      tenantPhone: '0901234101',
      residentsCount: 2,
      rent: 3000000,
      extraFees: [{ id: 'f1', label: 'Rác', amount: 100000 }],
      extraFeesTotal: 0,
      discount: 50000,
      priorDebt: 200000,
      prevElectric: 1000,
      currElectric: 1100,
      electricPhotoUri: null,
      electricReadAt: null,
      electricCost: 0,
      electricSummary: '',
      electricBreakdown: [],
      trackWaterMeter: true,
      prevWater: 50,
      currWater: null,
      waterPhotoUri: null,
      waterReadAt: null,
      waterCost: 0,
      waterDrainageCost: 0,
      waterVatCost: 0,
      waterSummary: '',
      waterBreakdown: [],
      totalAmount: 0,
      paidAmount: 0,
      paidAt: null,
      invoiceSent: false,
      invoiceSentAt: null,
      status: 'open',
      vacatedAt: null,
      notes: '',
    };

    expect(isCycleMeterComplete(rawCycle, room, acc)).toBe(false);
    const withWater = { ...rawCycle, currWater: 55 };
    expect(isCycleMeterComplete(withWater, room, acc)).toBe(true);

    const calc = recalculateCycle(withWater, room, acc);
    // 3,000,000 + 100*3,500 (350,000) + 5*18,000 (90,000) + 100,000 + 200,000 - 50,000 = 3,690,000
    expect(calc.totalAmount).toBe(3690000);
  });
});
