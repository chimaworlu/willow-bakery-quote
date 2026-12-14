import { describe, expect, it } from 'vitest';
import { facts, formatGBP } from './facts.ts';

describe('facts', () => {
  it('payment totals match: 12 x £82 = £984, first £82 at checkout, no fees', () => {
    const { payment, monthlyPrice, business } = facts;

    expect(payment.monthly).toBe(monthlyPrice[business.employees.corrected]);
    expect(payment.monthly).toBe(82);
    expect(payment.instalments).toBe(12);
    expect(payment.total).toBe(payment.instalments * payment.monthly);
    expect(payment.total).toBe(984);
    expect(payment.dueAtCheckout).toBe(82);
    expect(payment.extraFees).toBe(0);
  });

  it('formats money as GBP', () => {
    expect(formatGBP(984)).toBe('£984');
    expect(formatGBP(1_000_000)).toBe('£1,000,000');
    expect(formatGBP(12.5)).toBe('£12.50');
  });
});
