import type { AccountSettings, Room, RoomCycle } from '@/types/models';
import { buildCycleDatesForMonth, getNextYearMonth } from '@/utils/format';
import { isCycleMeterComplete, recalculateCycle } from '@/utils/pricing';
import { generatePaymentCode } from '@/utils/paymentCode';

export interface BatchRolloverReadyItem {
  room: Room;
  cycle: RoomCycle;
  carriedBalance: number; // > 0: Prior Debt, < 0: Prepaid Credit
}

export interface BatchRolloverIncompleteItem {
  room: Room;
  cycle: RoomCycle | null;
}

export interface BatchRolloverPreview {
  ready: BatchRolloverReadyItem[];
  incomplete: BatchRolloverIncompleteItem[];
}

export function computeCarriedBalance(cycle: Pick<RoomCycle, 'totalAmount' | 'paidAmount'>): number {
  return cycle.totalAmount - cycle.paidAmount;
}

export function buildBatchRolloverPreview(
  rooms: Room[],
  cycles: RoomCycle[],
  account: AccountSettings,
  houseFilter: string | 'all' | 'unassigned'
): BatchRolloverPreview {
  const openCycleByRoom = new Map<string, RoomCycle>();
  for (const c of cycles) {
    if (c.status === 'open') {
      openCycleByRoom.set(c.roomId, c);
    }
  }

  const ready: BatchRolloverReadyItem[] = [];
  const incomplete: BatchRolloverIncompleteItem[] = [];

  for (const room of rooms) {
    if (room.status !== 'occupied') continue;
    if (houseFilter === 'unassigned' && room.houseId !== null) continue;
    if (houseFilter !== 'all' && houseFilter !== 'unassigned' && room.houseId !== houseFilter) {
      continue;
    }

    const openCycle = openCycleByRoom.get(room.id) ?? null;
    if (!openCycle || !isCycleMeterComplete(openCycle, room, account)) {
      incomplete.push({ room, cycle: openCycle });
      continue;
    }

    ready.push({
      room,
      cycle: openCycle,
      carriedBalance: computeCarriedBalance(openCycle),
    });
  }

  return { ready, incomplete };
}

export function buildNextCycleFromPrevious(
  room: Room,
  curCycle: RoomCycle,
  account: AccountSettings,
  nextCycleId: string
): { updatedRoom: Room; nextCycle: RoomCycle } {
  const newBaselineElec =
    curCycle.currElectric !== null ? curCycle.currElectric : curCycle.prevElectric;
  const newBaselineWater =
    curCycle.currWater !== null ? curCycle.currWater : curCycle.prevWater;
  const carriedBalance = computeCarriedBalance(curCycle);

  const nextYm = getNextYearMonth(curCycle.cycleMonth);
  const nextDates = buildCycleDatesForMonth(nextYm.year, nextYm.month, room.collectDay);

  const updatedRoom: Room = {
    ...room,
    prevElectric: newBaselineElec,
    prevWater: newBaselineWater,
    updatedAt: new Date().toISOString(),
  };

  const rawNext: RoomCycle = {
    id: nextCycleId,
    roomId: room.id,
    cycleMonth: nextDates.cycleMonth,
    cycleLabel: nextDates.cycleLabel,
    startDate: nextDates.startDate,
    endDate: nextDates.endDate,
    dueDate: nextDates.dueDate,
    tenantName: updatedRoom.tenantName,
    tenantPhone: updatedRoom.tenantPhone,
    residentsCount: updatedRoom.residentsCount,
    rent: updatedRoom.rent,
    extraFees: updatedRoom.extraFees,
    extraFeesTotal: 0,
    discount: updatedRoom.discount,
    priorDebt: carriedBalance,
    prevElectric: newBaselineElec,
    currElectric: null,
    electricPhotoUri: null,
    electricReadAt: null,
    electricCost: 0,
    electricSummary: '',
    electricBreakdown: [],
    trackWaterMeter: updatedRoom.trackWaterMeter,
    prevWater: newBaselineWater,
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
    paymentCode: generatePaymentCode(nextCycleId),
  };

  return {
    updatedRoom,
    nextCycle: recalculateCycle(rawNext, updatedRoom, account),
  };
}
