import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MESSAGES, validateEmployees, validateQuestions } from '../data/validation.ts';
import {
  QUOTE_DELAY_MS,
  QuoteError,
  QuoteUnavailableError,
  demoFailure,
  demoUpdateFailure,
  forgetQuotes,
  quotesCreated,
  requestQuote,
} from '../services/pricing.ts';
import type { Answers } from './answers.ts';
import { editDraftFrom, saveEdit, type PriceState } from './editAnswers.ts';
import { nextUnfinishedStep, resumeStep } from './resume.ts';
import { STORAGE_KEY, loadDraft, type DraftStorage } from './storage.ts';

const answers = (employeesText: string): Answers => ({
  activity: 'retail-bakery',
  businessName: 'Willow Bakery',
  businessAddress: '24 Willow Lane, Bristol, BS1 4QA',
  contactName: 'Alex Morgan',
  contactEmail: 'alex@willowbakery.example',
  tradingSince: '2023',
  covers: ['public-liability', 'business-equipment'],
  annualTurnoverText: '£180,000',
  annualTurnover: 180000,
  employeesText,
  employees: /^\d+$/.test(employeesText) ? Number(employeesText) : null,
  previousClaims: 'no',
  coverStartText: '7 December 2026',
  coverStart: '2026-12-07',
});

const noPrice = (people: string) =>
  `We can't give an online price for ${people}. Online prices are available for 2 or 4 employees. Enter 2 or 4.`;

beforeEach(() => {
  vi.useFakeTimers();
  forgetQuotes();
  demoFailure.set(false);
  demoUpdateFailure.set(false);
});
afterEach(() => vi.useRealTimers());

describe('employees validation (screen 4 and the edit panel)', () => {
  it('2 and 4 are valid', () => {
    expect(validateEmployees('2')).toBeNull();
    expect(validateEmployees('4')).toBeNull();
  });

  it('1, 3, 5 and 0 say no online price is available and what to enter', () => {
    expect(validateEmployees('1')).toBe(noPrice('1 employee'));
    expect(validateEmployees('3')).toBe(noPrice('3 employees'));
    expect(validateEmployees('5')).toBe(noPrice('5 employees'));
    expect(validateEmployees('0')).toBe(noPrice('0 employees'));
  });

  it('2.5, -1, blank and "abc" keep the whole-number message', () => {
    for (const typed of ['2.5', '-1', '', 'abc']) expect(validateEmployees(typed), typed).toBe(MESSAGES.employeesFormat);
  });

  it('screen 4 and the edit panel use the same validator and keep what was typed', () => {
    const screen4 = validateQuestions(answers('3'));
    expect(screen4).toEqual({ employees: noPrice('3 employees') });
    const state: PriceState = { answers: answers('2'), quote: null, previousQuote: null, acceptance: null, purchase: null };
    const draft = { ...editDraftFrom(state.answers), employeesText: '3' };
    expect(saveEdit(state, draft)).toEqual({ kind: 'invalid', errors: { employees: noPrice('3 employees') } });
    expect(draft.employeesText).toBe('3');
  });
});

describe('pricing', () => {
  it('rejects 3 employees at once with its own "unavailable" error, making no quote', async () => {
    const result = await requestQuote(answers('3')).catch((error: unknown) => error);
    expect(result).toBeInstanceOf(QuoteUnavailableError);
    expect(result).not.toBeInstanceOf(QuoteError);
    expect((result as Error).message).toBe('No online price is available for 3 employees.');
    expect(quotesCreated()).toBe(0);
  });

  it('is separate from the demo failure switches: it never uses one up', async () => {
    demoFailure.set(true);
    demoUpdateFailure.set(true);
    await expect(requestQuote(answers('3'), 'quote')).rejects.toBeInstanceOf(QuoteUnavailableError);
    await expect(requestQuote(answers('5'), 'update')).rejects.toBeInstanceOf(QuoteUnavailableError);
    expect(demoFailure.get()).toBe(true);
    expect(demoUpdateFailure.get()).toBe(true);
    // The switch still fails the next real request, as a service failure.
    const next = requestQuote(answers('4')).catch((error: unknown) => error);
    await vi.advanceTimersByTimeAsync(QUOTE_DELAY_MS);
    expect(await next).toBeInstanceOf(QuoteError);
  });
});

describe('resume', () => {
  function storageWith(value: unknown): DraftStorage {
    const data: Record<string, string> = { [STORAGE_KEY]: JSON.stringify(value) };
    return { getItem: (key) => data[key] ?? null, setItem: (key, v) => void (data[key] = v), removeItem: (key) => void delete data[key] };
  }

  it('a saved draft with 3 employees resumes at the questionnaire, never at a quote step', () => {
    const draft = loadDraft(storageWith({ step: 'check', answers: answers('3') }))!;
    expect(draft.answers.employees).toBe(3);
    expect(nextUnfinishedStep(draft.answers)).toBe('questionnaire');
    expect(resumeStep(draft.answers, draft.quote, draft.previousQuote, draft.acceptance, draft.purchase, draft.step)).toBe(
      'questionnaire',
    );
  });

  it('a saved quote for 3 employees is thrown away on load', () => {
    const quote = { id: 'Q3', key: 'x', employees: 3, monthlyPrice: 70, cover: { covers: [], exclusions: [], publicLiabilityLimit: null, equipmentCover: null, equipmentExcess: null, start: '2026-12-07' }, createdAt: '2026-12-07T10:00:00.000Z' };
    const draft = loadDraft(storageWith({ step: 'quote', answers: answers('2'), quote: null, previousQuote: quote }))!;
    expect(draft.previousQuote).toBeNull();
  });
});

describe('no invented price', () => {
  // Every code and text file in src, and the README, as text. (The logo's
  // vector path is left out: its coordinates are not prices.)
  const sources = import.meta.glob<string>(['/src/**/*.{ts,tsx,css,html,md}', '!/src/state/headcount.test.ts'], {
    query: '?raw',
    import: 'default',
    eager: true,
  });
  const readme = import.meta.glob<string>('/README.md', { query: '?raw', import: 'default', eager: true });

  it('src and README.md never mention 73.5 or £73', () => {
    const searched = { ...sources, ...readme };
    expect(Object.keys(searched).length).toBeGreaterThan(40);
    const invented = ['73' + '.5', '£' + '73'];
    const hits = Object.entries(searched)
      .filter(([, text]) => invented.some((price) => text.includes(price)))
      .map(([path]) => path);
    expect(hits).toEqual([]);
  });
});
