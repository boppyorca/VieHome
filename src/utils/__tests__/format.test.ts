import { describe, expect, it } from 'vitest';
import { formatVnd, parseVietnameseMoneyInput } from '@/utils/format';

describe('parseVietnameseMoneyInput (Postel)', () => {
  it('parses standard integer and dot-formatted VND', () => {
    expect(parseVietnameseMoneyInput('3500000')).toBe(3500000);
    expect(parseVietnameseMoneyInput('3.500.000')).toBe(3500000);
    expect(parseVietnameseMoneyInput('3.500.000 đ')).toBe(3500000);
  });

  it('parses Vietnamese shorthand like 3tr5, 3,5tr, 500k', () => {
    expect(parseVietnameseMoneyInput('3tr5')).toBe(3500000);
    expect(parseVietnameseMoneyInput('3tr50')).toBe(3500000);
    expect(parseVietnameseMoneyInput('3,5tr')).toBe(3500000);
    expect(parseVietnameseMoneyInput('3.5 tr')).toBe(3500000);
    expect(parseVietnameseMoneyInput('500k')).toBe(500000);
    expect(parseVietnameseMoneyInput('12tr')).toBe(12000000);
  });

  it('formats VND consistently', () => {
    expect(formatVnd(3500000)).toBe('3.500.000 đ');
  });
});
