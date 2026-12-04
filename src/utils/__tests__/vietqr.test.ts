import { describe, expect, it } from 'vitest';
import { buildVietQrImageUrl, sanitizeVietQrAddInfo } from '@/utils/vietqr';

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
});
