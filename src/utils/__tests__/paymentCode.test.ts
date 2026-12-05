import { describe, expect, it } from 'vitest';
import { extractPaymentCodeFromMemo, generatePaymentCode } from '@/utils/paymentCode';
import { buildVietQrDeeplinkUrl } from '@/utils/vietqr';
import { findBankByBin } from '@/constants/banks';

describe('paymentCode & VietQR deeplinks', () => {
  it('generates deterministic PT XXXX code and parses memos', () => {
    const code = generatePaymentCode('cycle_123');
    expect(code).toMatch(/^PT [A-Z0-9]{4}$/);
    expect(generatePaymentCode('cycle_123')).toBe(code);

    expect(extractPaymentCodeFromMemo(`CK ${code} tien phong 101`)).toBe(code);
    expect(extractPaymentCodeFromMemo(code.replace(' ', ''))).toBe(code);
    expect(extractPaymentCodeFromMemo('Chuyen khoan tien phong')).toBeNull();
  });

  it('maps VIET_BANKS to dl.vietqr.io deeplink URLs', () => {
    const vcb = findBankByBin('970436');
    expect(vcb?.deeplinkAppId).toBe('vcb');

    const url = buildVietQrDeeplinkUrl({
      appId: 'mb',
      bankBin: '970436',
      accountNumber: '0123456789',
      accountName: 'NGUYEN VAN A',
      amount: 3200000,
      addInfo: 'PT 4K9A P101',
    });
    expect(url).toContain('https://dl.vietqr.io/pay?');
    expect(url).toContain('app=mb');
    expect(url).toContain('ba=0123456789%40vcb');
    expect(url).toContain('am=3200000');
  });
});
