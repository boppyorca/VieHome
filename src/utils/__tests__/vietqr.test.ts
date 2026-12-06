import { describe, expect, it } from 'vitest';
import {
  buildDebtReminderZaloMessage,
  buildVietQrImageUrl,
  sanitizeVietQrAddInfo,
} from '@/utils/vietqr';
import type { Room, RoomCycle } from '@/types/models';

describe('vietqr utilities', () => {
  it('strips Vietnamese diacritics and caps addInfo at 50 chars', () => {
    const clean = sanitizeVietQrAddInfo('Tiền phòng P101 — Đợt 12/2026 (anh Đạt đóng)');
    expect(clean).toBe('Tien phong P101 Dot 12 2026 anh Dat dong');
    expect(clean.length).toBeLessThanOrEqual(50);
  });

  it('builds valid Napas img.vietqr.io URL', () => {
    const url = buildVietQrImageUrl({
      bankBin: '970436',
      accountNumber: '1029 3847 56',
      accountName: 'Nguyễn Văn Chủ Trọ',
      amount: 3690000,
      addInfo: 'Tien phong P101 T12 2026',
    });
    expect(url).toContain('https://img.vietqr.io/image/970436-1029384756-compact2.png?');
    expect(url).toContain('amount=3690000');
    expect(url).toContain('accountName=NGUYEN+VAN+CHU+TRO');
  });

  it('builds concise Zalo debt reminder with remaining amount and public link', () => {
    const msg = buildDebtReminderZaloMessage({
      room: { roomCode: 'P101' } as Room,
      cycle: {
        cycleLabel: '12/2026',
        tenantName: 'An',
        totalAmount: 3500000,
        paidAmount: 1000000,
        dueDate: '2026-12-05',
        paymentCode: 'PT 4K9A',
      } as RoomCycle,
      bank: { bankBin: '970436', bankAccountNumber: '0123456789', bankAccountName: 'CHU TRO' },
      publicUrl: 'https://viehome.app/p/tok123',
    });
    expect(msg).toContain('2.500.000 đ');
    expect(msg).toContain('PT 4K9A');
    expect(msg).toContain('https://viehome.app/p/tok123');
  });
});
