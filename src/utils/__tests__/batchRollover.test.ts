import { describe, expect, it } from 'vitest';
import {
  buildBatchRolloverPreview,
  buildNextCycleFromPrevious,
  computeCarriedBalance,
} from '@/utils/batchRollover';
import { createDefaultAccountSettings } from '@/utils/demoSeed';
import type { Room, RoomCycle } from '@/types/models';

function makeRoom(id: string, roomCode: string, houseId = 'h1'): Room {
  return {
    id,
    houseId,
    roomCode,
    floor: 1,
    photoUri: null,
    notes: '',
    status: 'occupied',
    tenantName: `Khách ${roomCode}`,
    tenantPhone: '0900000000',
    residentsCount: 1,
    contractUntil: null,
    deposit: 0,
    depositReturnedAt: null,
    rent: 3000000,
    extraFees: [],
    discount: 0,
    meterDay: 31,
    collectDay: 5,
    prevElectric: 100,
    prevWater: 10,
    trackWaterMeter: true,
    useCustomElectricPricing: false,
    electricPricingOverride: 'fixed',
    electricRateOverride: 3500,
    useCustomWaterPricing: false,
    waterPricingOverride: 'per_m3',
    waterRateOverride: 15000,
    flatWaterFeeOverride: 100000,
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
  };
}

function makeCycle(
  id: string,
  roomId: string,
  overrides: Partial<RoomCycle> = {}
): RoomCycle {
  return {
    id,
    roomId,
    cycleMonth: '2026-11',
    cycleLabel: '11/2026',
    startDate: '2026-11-01',
    endDate: '2026-11-30',
    dueDate: '2026-12-05',
    tenantName: 'Khách',
    tenantPhone: '0900000000',
    residentsCount: 1,
    rent: 3000000,
    extraFees: [],
    extraFeesTotal: 0,
    discount: 0,
    priorDebt: 0,
    prevElectric: 100,
    currElectric: 150,
    electricPhotoUri: null,
    electricReadAt: null,
    electricCost: 175000,
    electricSummary: '',
    electricBreakdown: [],
    trackWaterMeter: true,
    prevWater: 10,
    currWater: 15,
    waterPhotoUri: null,
    waterReadAt: null,
    waterCost: 75000,
    waterDrainageCost: 0,
    waterVatCost: 0,
    waterSummary: '',
    waterBreakdown: [],
    totalAmount: 3250000,
    paidAmount: 3250000,
    paidAt: null,
    invoiceSent: true,
    invoiceSentAt: null,
    status: 'open',
    vacatedAt: null,
    notes: '',
    ...overrides,
  };
}

describe('batchRollover', () => {
  it('separates Meter Complete rooms from incomplete rooms', () => {
    const account = createDefaultAccountSettings();
    const r1 = makeRoom('r1', '101');
    const r2 = makeRoom('r2', '102');
    const c1 = makeCycle('c1', 'r1', { currElectric: 150, currWater: 15 });
    const c2 = makeCycle('c2', 'r2', { currElectric: 150, currWater: null });

    const preview = buildBatchRolloverPreview([r1, r2], [c1, c2], account, 'all');
    expect(preview.ready.map((x) => x.room.id)).toEqual(['r1']);
    expect(preview.incomplete.map((x) => x.room.id)).toEqual(['r2']);
  });

  it('carries forward Prepaid Credit as negative priorDebt when overpaid', () => {
    const account = createDefaultAccountSettings();
    const r1 = makeRoom('r1', '101');
    const c1 = makeCycle('c1', 'r1', { totalAmount: 3250000, paidAmount: 3500000 });

    expect(computeCarriedBalance(c1)).toBe(-250000);

    const { nextCycle } = buildNextCycleFromPrevious(r1, c1, account, 'c2');
    expect(nextCycle.priorDebt).toBe(-250000);
    expect(nextCycle.prevElectric).toBe(150);
    expect(nextCycle.prevWater).toBe(15);
    expect(nextCycle.totalAmount).toBe(2750000);
  });
});
