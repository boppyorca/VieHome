import type { AppDatabaseState, OutboxMutation, Room, RoomCycle } from '@/types/models';
import { getContractStatus } from '@/utils/format';
import { isCycleMeterComplete } from '@/utils/pricing';

export type HomePrimaryActionKind =
  | 'collect_meter'
  | 'send_invoices'
  | 'view_debt'
  | 'all_done';

export interface HomeCycleSummary {
  hasAnyData: boolean;
  filteredRoomsCount: number;
  activeCycleLabel: string | null;
  pendingMeterCount: number;
  unsentInvoiceCount: number;
  debtRoomCount: number;
  unmatchedCount: number;
  rejectedOutboxCount: number;
  totalCollected: number;
  totalReceivable: number;
  paidRoomsCount: number;
  occupiedCount: number;
  vacantCount: number;
  expiringCount: number;
  expiredCount: number;
  primaryAction: HomePrimaryActionKind;
}

export function matchesHouseFilter(
  room: Pick<Room, 'houseId'>,
  selectedHouseId: string | 'all' | 'unassigned'
): boolean {
  if (selectedHouseId === 'all') return true;
  if (selectedHouseId === 'unassigned') return room.houseId === null;
  return room.houseId === selectedHouseId;
}

export function computeHomeCycleSummary(params: {
  state: AppDatabaseState;
  selectedHouseId: string | 'all' | 'unassigned';
  outbox?: OutboxMutation[];
}): HomeCycleSummary {
  const { state, selectedHouseId, outbox = [] } = params;

  const activeHousesCount = state.houses.filter((h) => !h.archived).length;
  const activeRooms = state.rooms.filter((r) => r.status !== 'archived');
  const hasAnyData = activeHousesCount > 0 || activeRooms.length > 0;

  const filteredRooms = activeRooms.filter((r) => matchesHouseFilter(r, selectedHouseId));
  const openCycleByRoom = new Map<string, RoomCycle>();
  for (const c of state.cycles) {
    if (c.status === 'open') {
      openCycleByRoom.set(c.roomId, c);
    }
  }

  let occupiedCount = 0;
  let vacantCount = 0;
  let expiringCount = 0;
  let expiredCount = 0;

  let pendingMeterCount = 0;
  let unsentInvoiceCount = 0;
  let debtRoomCount = 0;
  let totalCollected = 0;
  let totalReceivable = 0;
  let paidRoomsCount = 0;

  const labelCounts = new Map<string, number>();

  for (const room of filteredRooms) {
    if (room.status === 'vacant') {
      vacantCount += 1;
      continue;
    }
    if (room.status !== 'occupied') continue;

    occupiedCount += 1;
    const contract = getContractStatus(room.contractUntil);
    if (contract.status === 'expiring_soon') expiringCount += 1;
    else if (contract.status === 'expired') expiredCount += 1;

    const cycle = openCycleByRoom.get(room.id);
    if (!cycle) continue;

    labelCounts.set(cycle.cycleLabel, (labelCounts.get(cycle.cycleLabel) ?? 0) + 1);
    totalCollected += cycle.paidAmount;
    totalReceivable += cycle.totalAmount;

    if (cycle.totalAmount > 0 && cycle.paidAmount >= cycle.totalAmount) {
      paidRoomsCount += 1;
    }

    const meterDone = isCycleMeterComplete(cycle, room, state.account);
    if (!meterDone) {
      pendingMeterCount += 1;
    } else if (!cycle.invoiceSent) {
      unsentInvoiceCount += 1;
    } else if (cycle.paidAmount < cycle.totalAmount) {
      debtRoomCount += 1;
    }
  }

  let activeCycleLabel: string | null = null;
  let topCount = 0;
  for (const [label, count] of labelCounts.entries()) {
    if (count > topCount) {
      topCount = count;
      activeCycleLabel = label;
    }
  }

  const unmatchedCount = (state.unmatchedTransfers ?? []).filter(
    (t) => !t.dismissed && t.assignedCycleId === null
  ).length;

  const rejectedOutboxCount = outbox.filter((m) => m.status === 'rejected').length;

  let primaryAction: HomePrimaryActionKind = 'all_done';
  if (pendingMeterCount > 0) primaryAction = 'collect_meter';
  else if (unsentInvoiceCount > 0) primaryAction = 'send_invoices';
  else if (debtRoomCount > 0) primaryAction = 'view_debt';

  return {
    hasAnyData,
    filteredRoomsCount: filteredRooms.length,
    activeCycleLabel,
    pendingMeterCount,
    unsentInvoiceCount,
    debtRoomCount,
    unmatchedCount,
    rejectedOutboxCount,
    totalCollected,
    totalReceivable,
    paidRoomsCount,
    occupiedCount,
    vacantCount,
    expiringCount,
    expiredCount,
    primaryAction,
  };
}
