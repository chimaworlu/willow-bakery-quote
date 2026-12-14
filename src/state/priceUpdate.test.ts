import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { formatGBP } from '../data/facts.ts';
import { outOfDateText, priceChange } from '../data/quoteText.ts';
import {
  QUOTE_DELAY_MS,
  demoFailure,
  demoUpdateFailure,
  forgetQuotes,
  quotesCreated,
  requestQuote,
  type Quote,
} from '../services/pricing.ts';
import type { Answers } from './answers.ts';
import { editDraftFrom, quoteFailed, saveEdit, type PriceState } from './editAnswers.ts';
import { resumeStep } from './resume.ts';

const answers = (employees: number): Answers => ({
  activity: 'retail-bakery',
  businessName: 'Willow Bakery',
  businessAddress: '24 Willow Lane, Bristol, BS1 4QA',
  contactName: 'Alex Morgan',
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

/** Lets the fake 2.5 seconds pass and gives back the result without throwing. */
async function settle<T>(promise: Promise<T>) {
  const result = promise.then(
    (value) => ({ ok: true as const, value }),
    (error: unknown) => ({ ok: false as const, error }),
  );
  await vi.advanceTimersByTimeAsync(QUOTE_DELAY_MS);
  return result;
}

async function quoteFor(employees: number, purpose: 'quote' | 'update' = 'quote'): Promise<Quote> {
  const result = await settle(requestQuote(answers(employees), purpose));
  if (!result.ok) throw new Error('expected a quote');
  return result.value;
}

beforeEach(() => {
  vi.useFakeTimers();
  forgetQuotes();
  demoFailure.set(false);
  demoUpdateFailure.set(false);
});
afterEach(() => vi.useRealTimers());

describe('updated price', () => {
  it('2 to 4 employees: £82, £17 more, explained from the real numbers', async () => {
    const before = await quoteFor(2);
    const after = await quoteFor(4, 'update');
    expect(after.monthlyPrice).toBe(82);
    const change = priceChange(before, after);
    expect(change).toMatchObject({ direction: 'up', difference: 17, coverSame: true, title: 'Why did my price go up?' });
    expect(change.explanation).toBe(
      'It is £17 a month more because you now have 4 employees, not 2. Your cover has not changed.',
    );
  });

  it('2 to 3 employees: £73.50, £8.50 more', async () => {
    const before = await quoteFor(2);
    const after = await quoteFor(3, 'update');
    expect(formatGBP(after.monthlyPrice)).toBe('£73.50');
    const change = priceChange(before, after);
    expect(formatGBP(change.difference)).toBe('£8.50');
    expect(change.explanation).toBe(
      'It is £8.50 a month more because you now have 3 employees, not 2. Your cover has not changed.',
    );
  });

  it('a lower or unchanged price says so', async () => {
    const four = await quoteFor(4);
    const three = await quoteFor(3, 'update');
    expect(priceChange(four, three).explanation).toBe(
      'It is £8.50 a month less because you now have 3 employees, not 4. Your cover has not changed.',
    );
    const sameAgain: Quote = { ...four, id: 'OTHER', cover: { ...four.cover, start: '2027-01-01' } };
    const same = priceChange(four, sameAgain);
    expect(same.direction).toBe('same');
    expect(same.explanation).toBe('Your price has not changed. It is still £82 a month. Your cover has not changed.');
  });

  it('compares the cover details of both quotes', async () => {
    const before = await quoteFor(2);
    const after = { ...before, cover: { ...before.cover, equipmentCover: null, equipmentExcess: null } };
    expect(priceChange(before, after).coverSame).toBe(false);
    expect(priceChange(before, after).explanation).toMatch(/Your cover has changed\.$/);
  });

  it('P6 text names the priced and the saved employee counts', async () => {
    expect(outOfDateText(await quoteFor(2), 4)).toBe('This price is for 2 employees. You now have 4.');
  });
});

describe('"Fail the next price update"', () => {
  it('is independent of "Fail the next quote"', async () => {
    demoUpdateFailure.set(true);
    expect((await settle(requestQuote(answers(2), 'quote'))).ok).toBe(true);
    expect(demoUpdateFailure.get()).toBe(true);

    demoFailure.set(true);
    expect((await settle(requestQuote(answers(4), 'update'))).ok).toBe(false);
    expect(demoUpdateFailure.get()).toBe(false);
    expect(demoFailure.get()).toBe(true);
  });

  it('wins over a stored quote for the same answers', async () => {
    await quoteFor(4, 'update');
    demoUpdateFailure.set(true);
    expect((await settle(requestQuote(answers(4), 'update'))).ok).toBe(false);
  });

  it('a failed update keeps the corrected answers and previousQuote, creates no quote, and one retry makes one quote', async () => {
    const first = await quoteFor(2);
    const edited = saveEdit({ answers: answers(2), quote: first, previousQuote: null, acceptance: null, purchase: null }, {
      ...editDraftFrom(answers(2)),
      employeesText: '4',
    });
    if (edited.kind !== 'changed') throw new Error('expected a change');

    demoUpdateFailure.set(true);
    const failed = await settle(requestQuote(edited.state.answers, 'update'));
    expect(failed.ok).toBe(false);
    const afterFailure: PriceState = quoteFailed(edited.state);
    expect(afterFailure.answers.employees).toBe(4);
    expect(afterFailure.previousQuote?.monthlyPrice).toBe(65);
    expect(afterFailure.quote).toBeNull();
    expect(quotesCreated()).toBe(1); // only the first quote

    // Try again pressed many times: one request, one new quote.
    const retries = [1, 2, 3].map(() => requestQuote(afterFailure.answers, 'update'));
    expect(new Set(retries).size).toBe(1);
    const results = await Promise.all(retries.map(settle));
    expect(results.every((result) => result.ok && result.value.monthlyPrice === 82)).toBe(true);
    expect(quotesCreated()).toBe(2);
  });
});

describe('resume after an edit', () => {
  it('ready quote plus previousQuote resumes at step 10', async () => {
    const before = await quoteFor(2);
    const after = await quoteFor(4, 'update');
    expect(resumeStep(answers(4), after, before)).toBe('updated');
    expect(resumeStep(answers(4), after, null)).toBe('quote');
  });

  it('no quote but a previousQuote resumes at the P6 quote screen; neither resumes at Check answers', async () => {
    const before = await quoteFor(2);
    expect(resumeStep(answers(4), null, before)).toBe('quote');
    expect(resumeStep(answers(4), null, null)).toBe('check');
    // A quote for other answers counts as none.
    expect(resumeStep(answers(3), before, before)).toBe('quote');
  });
});
