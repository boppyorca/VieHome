import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { AccountSettings, Room, RoomCycle } from '@/types/models';
import { isCycleMeterComplete } from './pricing';
import { getContractStatus } from './format';

export interface UpcomingReminderPreview {
  id: string;
  type: 'meter' | 'collect' | 'contract';
  title: string;
  body: string;
  dateLabel: string;
}

/**
 * Compute upcoming reminder items for display in ProfileNotificationsScreen
 * ("Các phòng có cùng hạn trong ngày được gộp chung vào một thông báo").
 */
export function buildUpcomingReminders(
  account: AccountSettings,
  rooms: Room[],
  cycles: RoomCycle[]
): UpcomingReminderPreview[] {
  if (!account.notifications.enabled) return [];

  const occupiedRooms = rooms.filter((r) => r.status === 'occupied');
  const openCycleByRoom = new Map<string, RoomCycle>();
  for (const c of cycles) {
    if (c.status === 'open') openCycleByRoom.set(c.roomId, c);
  }

  const previews: UpcomingReminderPreview[] = [];
  const timeStr = `${String(account.notifications.hour).padStart(2, '0')}:${String(
    account.notifications.minute
  ).padStart(2, '0')}`;

  // 1. Meter reminders grouped by meterDay
  if (account.notifications.meterReminder) {
    const byMeterDay = new Map<number, Room[]>();
    for (const r of occupiedRooms) {
      const cyc = openCycleByRoom.get(r.id);
      if (cyc && !isCycleMeterComplete(cyc, r, account)) {
        const list = byMeterDay.get(r.meterDay) ?? [];
        list.push(r);
        byMeterDay.set(r.meterDay, list);
      }
    }
    for (const [day, list] of byMeterDay.entries()) {
      const codes = list.map((r) => r.roomCode).slice(0, 4).join(', ');
      previews.push({
        id: `meter_${day}`,
        type: 'meter',
        title: 'Đến ngày chốt chỉ số điện nước',
        body:
          list.length === 1
            ? `Phòng ${list[0].roomCode} (${list[0].tenantName}) đến lịch chốt chỉ số điện nước.`
            : `${codes}${list.length > 4 ? '…' : ''} đến lịch chốt chỉ số điện nước (${list.length} phòng).`,
        dateLabel: `Ngày ${day} hàng tháng · ${timeStr}`,
      });
    }
  }

  // 2. Collection reminders grouped by collectDay
  if (account.notifications.collectReminder) {
    const byCollectDay = new Map<number, Room[]>();
    for (const r of occupiedRooms) {
      const cyc = openCycleByRoom.get(r.id);
      if (cyc && (cyc.totalAmount === 0 || cyc.paidAmount < cyc.totalAmount)) {
        const list = byCollectDay.get(r.collectDay) ?? [];
        list.push(r);
        byCollectDay.set(r.collectDay, list);
      }
    }
    for (const [day, list] of byCollectDay.entries()) {
      const codes = list.map((r) => r.roomCode).slice(0, 4).join(', ');
      previews.push({
        id: `collect_${day}`,
        type: 'collect',
        title: 'Đến hạn thu tiền phòng',
        body:
          list.length === 1
            ? `Phòng ${list[0].roomCode} (${list[0].tenantName}) đến hạn thu tiền phòng.`
            : `${codes}${list.length > 4 ? '…' : ''} đến hạn thu tiền phòng (${list.length} phòng).`,
        dateLabel: `Ngày ${day} hàng tháng · ${timeStr}`,
      });
    }
  }

  // 3. Contract expiry reminders (<=30 days or expired)
  if (account.notifications.contractReminder) {
    const expiringRooms = occupiedRooms.filter((r) => {
      const st = getContractStatus(r.contractUntil);
      return st.status === 'expiring_soon' || st.status === 'expired';
    });
    if (expiringRooms.length > 0) {
      const codes = expiringRooms.map((r) => r.roomCode).slice(0, 4).join(', ');
      previews.push({
        id: 'contract_expiring',
        type: 'contract',
        title: 'Hợp đồng sắp hết / hết hạn',
        body:
          expiringRooms.length === 1
            ? `Hợp đồng phòng ${expiringRooms[0].roomCode} (${expiringRooms[0].tenantName}) đến hạn kiểm tra / gia hạn.`
            : `Hợp đồng ${codes}${expiringRooms.length > 4 ? '…' : ''} sắp đến hạn hoặc đã hết hạn (${expiringRooms.length} phòng).`,
        dateLabel: `Nhắc trước 30 ngày, 7 ngày & đúng ngày · ${timeStr}`,
      });
    }
  }

  return previews;
}

export async function syncScheduledNotifications(
  account: AccountSettings,
  rooms: Room[],
  cycles: RoomCycle[]
): Promise<{ granted: boolean; count: number }> {
  if (Platform.OS === 'web') {
    const list = buildUpcomingReminders(account, rooms, cycles);
    return { granted: true, count: list.length };
  }

  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (!account.notifications.enabled) {
      return { granted: true, count: 0 };
    }

    const perm = await Notifications.getPermissionsAsync();
    let granted = perm.granted;
    if (!granted && perm.canAskAgain) {
      const req = await Notifications.requestPermissionsAsync();
      granted = req.granted;
    }
    if (!granted) {
      return { granted: false, count: 0 };
    }

    const previews = buildUpcomingReminders(account, rooms, cycles);
    let scheduled = 0;
    for (const item of previews) {
      if (item.id.startsWith('meter_') || item.id.startsWith('collect_')) {
        const day = Math.min(28, Math.max(1, parseInt(item.id.split('_')[1], 10) || 1));
        await Notifications.scheduleNotificationAsync({
          content: {
            title: item.title,
            body: item.body,
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.MONTHLY,
            day,
            hour: account.notifications.hour,
            minute: account.notifications.minute,
          },
        });
        scheduled++;
      }
    }
    return { granted: true, count: previews.length || scheduled };
  } catch {
    const list = buildUpcomingReminders(account, rooms, cycles);
    return { granted: false, count: list.length };
  }
}
