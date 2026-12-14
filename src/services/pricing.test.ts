import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EMPTY_ANSWERS, type Answers } from '../state/answers.ts';
import { QUOTE_DELAY_MS, demoFailure, forgetQuotes, monthlyPriceFor, quotesCreated, requestQuote } from './pricing.ts';

const answers = (employees: number): Answers => ({
  ...EMPTY_ANSWERS,
  activity: 'retail-bakery',
  businessName: 'Willow Bakery',
  contactEmail: 'alex@willowbakery.example',
  tradingSince: '2023',
  covers: ['public-liability', 'business-equipment'],
  annualTurnoverText: '£180,000',
  annualTurnover: 180000,
  employeesText: String(employees),
  employees,
  previousClaims: 'no',
  coverStartText: '7 December 2026',
  coverStart: '2026-12-07',
});

beforeEach(() => {
  vi.useFakeTimers();
  forgetQuotes();
  demoFailure.set(false);
});
afterEach(() => vi.useRealTimers());

/** Starts the request, lets the fake 2.5 seconds pass, and gives back the result. */
async function settle<T>(promise: Promise<T>) {
  const result = promise.then(
    (value) => ({ ok: true as const, value }),
    (error: unknown) => ({ ok: false as const, error }),
  );
  await vi.advanceTimersByTimeAsync(QUOTE_DELAY_MS);
  return result;
}

describe('pricing', () => {
  it('prices 2, 3 and 4 employees from facts.ts and rejects any other count', async () => {
    expect([2, 3, 4].map(monthlyPriceFor)).toEqual([65, 73.5, 82]);
    expect([0, 1, 5, null].map(monthlyPriceFor)).toEqual([null, null, null, null]);

    for (const [employees, price] of [[2, 65], [3, 73.5], [4, 82]]) {
      const result = await settle(requestQuote(answers(employees)));
      expect(result.ok && result.value.monthlyPrice).toBe(price);
    }
    const rejected = await settle(requestQuote(answers(5)));
    expect(rejected.ok).toBe(false);
  });

  it('waits about 2.5 seconds before answering', async () => {
    let done = false;
    void requestQuote(answers(2)).then(() => (done = true));
    await vi.advanceTimersByTimeAsync(QUOTE_DELAY_MS - 100);
    expect(done).toBe(false);
    await vi.advanceTimersByTimeAsync(100);
    expect(done).toBe(true);
  });

  it('two requests at the same time for the same answers make one quote', async () => {
    const first = requestQuote(answers(4));
    const second = requestQuote(answers(4));
    expect(second).toBe(first);
    const [a, b] = await Promise.all([settle(first), settle(second)]);
    expect(a.ok && b.ok && a.value.id === b.value.id).toBe(true);
    expect(quotesCreated()).toBe(1);

    // After success, the same answers get the stored quote at once.
    const again = await requestQuote(answers(4));
    expect(again.id).toBe(a.ok ? a.value.id : '');
    expect(quotesCreated()).toBe(1);
  });

  it('"Fail the next quote" fails once, switches itself off, then a retry succeeds', async () => {
    demoFailure.set(true);
    const failed = await settle(requestQuote(answers(2)));
    expect(failed.ok).toBe(false);
    expect(demoFailure.get()).toBe(false);
    expect(quotesCreated()).toBe(0);

    // Retrying many times at once is still one request and one quote.
    const retries = [requestQuote(answers(2)), requestQuote(answers(2)), requestQuote(answers(2))];
    const results = await Promise.all(retries.map(settle));
    expect(results.every((r) => r.ok)).toBe(true);
    expect(quotesCreated()).toBe(1);
  });

  it('"Fail the next quote" still fails when a quote for the same answers is already stored', async () => {
    const first = await settle(requestQuote(answers(3)));
    expect(first.ok).toBe(true);
    expect(quotesCreated()).toBe(1);

    // Back to Check answers, switch on, submit the same answers again.
    demoFailure.set(true);
    let settled = false;
    const failing = requestQuote(answers(3));
    void failing.then(
      () => (settled = true),
      () => (settled = true),
    );
    // It waits the normal delay before failing, like a real request.
    await vi.advanceTimersByTimeAsync(QUOTE_DELAY_MS - 100);
    expect(settled).toBe(false);
    // Repeated clicks while it is failing share the same request.
    expect(requestQuote(answers(3))).toBe(failing);
    const failed = await settle(failing);
    expect(failed.ok).toBe(false);
    expect(demoFailure.get()).toBe(false);

    // Try again, clicked many times: exactly one new quote, not the old one.
    const retries = [requestQuote(answers(3)), requestQuote(answers(3)), requestQuote(answers(3))];
    const results = await Promise.all(retries.map(settle));
    expect(results.every((r) => r.ok)).toBe(true);
    const ids = new Set(results.map((r) => (r.ok ? r.value.id : '')));
    expect(ids.size).toBe(1);
    expect(ids.has(first.ok ? first.value.id : '')).toBe(false);
    expect(quotesCreated()).toBe(2);

    // And that new quote is now the stored one.
    const stored = await requestQuote(answers(3));
    expect(ids.has(stored.id)).toBe(true);
    expect(quotesCreated()).toBe(2);
  });
});
