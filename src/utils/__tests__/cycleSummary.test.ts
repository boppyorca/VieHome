import { describe, expect, it } from 'vitest';
import { computeHomeCycleSummary } from '@/utils/cycleSummary';
import { createInitialDatabaseState } from '@/utils/demoSeed';
import type { Room, RoomCycle } from '@/types/models';

function makeRoom(id: string, houseId: string | null, status: Room['status'] = 'occupied'): Room {
  return {
    id,
    houseId,
    roomCode: id.toUpperCase(),
    floor: 1,
    photoUri: null,
    notes: '',
    status,
    tenantName: 'Test',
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
    prevElectric: 10,
    prevWater: 5,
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
    cycleMonth: '2026-12',
    cycleLabel: '12/2026',
    startDate: '2026-12-01',
    endDate: '2026-12-31',
    dueDate: '2027-01-05',
    tenantName: 'Test',
    tenantPhone: '0900000000',
    residentsCount: 1,
    rent: 3000000,
    extraFees: [],
    extraFeesTotal: 0,
    discount: 0,
    priorDebt: 0,
    prevElectric: 10,
    currElectric: 50,
    electricPhotoUri: null,
    electricReadAt: null,
    electricCost: 140000,
    electricSummary: '',
    electricBreakdown: [],
    trackWaterMeter: true,
    prevWater: 5,
    currWater: 10,
    waterPhotoUri: null,
    waterReadAt: null,
    waterCost: 75000,
    waterDrainageCost: 0,
    waterVatCost: 0,
    waterSummary: '',
    waterBreakdown: [],
    totalAmount: 3215000,
    paidAmount: 0,
    paidAt: null,
    invoiceSent: false,
    invoiceSentAt: null,
    status: 'open',
    vacatedAt: null,
    notes: '',
    ...overrides,
  };
}

describe('computeHomeCycleSummary', () => {
  it('filters unassigned rooms and selects primaryAction by cycle progress', () => {
    const state = createInitialDatabaseState();
    state.rooms = [
      makeRoom('r1', null, 'occupied'),
      makeRoom('r2', 'h1', 'occupied'),
      makeRoom('r3', null, 'vacant'),
    ];
    state.cycles = [
      makeCycle('c1', 'r1', { currElectric: null }),
      makeCycle('c2', 'r2', { invoiceSent: true, paidAmount: 3215000 }),
    ];

    const unassigned = computeHomeCycleSummary({ state, selectedHouseId: 'unassigned' });
    expect(unassigned.filteredRoomsCount).toBe(2);
    expect(unassigned.occupiedCount).toBe(1);
    expect(unassigned.vacantCount).toBe(1);
    expect(unassigned.pendingMeterCount).toBe(1);
    expect(unassigned.primaryAction).toBe('collect_meter');

    // Mark r1 complete, unsent -> send_invoices
    state.cycles[0].currElectric = 50;
    const step2 = computeHomeCycleSummary({ state, selectedHouseId: 'unassigned' });
    expect(step2.unsentInvoiceCount).toBe(1);
    expect(step2.primaryAction).toBe('send_invoices');

    // Mark r1 sent, unpaid -> view_debt
    state.cycles[0].invoiceSent = true;
    const step3 = computeHomeCycleSummary({ state, selectedHouseId: 'unassigned' });
    expect(step3.debtRoomCount).toBe(1);
    expect(step3.primaryAction).toBe('view_debt');

    // Mark r1 paid -> all_done
    state.cycles[0].paidAmount = 3215000;
    const step4 = computeHomeCycleSummary({ state, selectedHouseId: 'unassigned' });
    expect(step4.primaryAction).toBe('all_done');
    expect(step4.totalCollected).toBe(3215000);
  });
});
