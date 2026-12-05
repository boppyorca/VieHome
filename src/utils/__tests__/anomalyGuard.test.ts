import { describe, expect, it } from 'vitest';
import { checkMeterAnomaly } from '@/utils/anomalyGuard';

describe('anomalyGuard', () => {
  it('flags zero usage without blocking', () => {
    const res = checkMeterAnomaly({
      prevReading: 120,
      currReading: 120,
      historicalUsages: [40, 45, 50],
      meterLabel: 'điện',
      unitLabel: 'kWh',
    });
    expect(res?.kind).toBe('zero_usage');
    expect(res?.usage).toBe(0);
  });

  it('flags usage > 200% of 3-cycle rolling mean', () => {
    const res = checkMeterAnomaly({
      prevReading: 100,
      currReading: 220, // usage 120 > 200% of mean 50
      historicalUsages: [45, 50, 55, 200],
      meterLabel: 'điện',
      unitLabel: 'kWh',
    });
    expect(res?.kind).toBe('spike');
    expect(res?.meanUsage).toBe(50);
    expect(res?.usage).toBe(120);
  });

  it('returns null for normal usage within 200%', () => {
    const res = checkMeterAnomaly({
      prevReading: 100,
      currReading: 195, // usage 95 <= 100
      historicalUsages: [45, 50, 55],
      meterLabel: 'điện',
      unitLabel: 'kWh',
    });
    expect(res).toBeNull();
  });
});
