import { describe, expect, it } from 'vitest';
import { PRICED_EMPLOYEES, facts, formatGBP, hasOnlinePrice } from './facts.ts';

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

  it('has a monthly price for 2 and 4 employees only, as in the brief', () => {
    expect(facts.monthlyPrice).toEqual({ 2: 65, 4: 82 });
    expect(PRICED_EMPLOYEES).toEqual([2, 4]);
    expect([0, 1, 2, 3, 4, 5, null].map(hasOnlinePrice)).toEqual([false, false, true, false, true, false, false]);
  });

  it('formats money as GBP, with pence only when needed', () => {
    expect(formatGBP(65)).toBe('£65');
    expect(formatGBP(984)).toBe('£984');
    expect(formatGBP(1_000_000)).toBe('£1,000,000');
    expect(formatGBP(12.5)).toBe('£12.50');
  });
});
