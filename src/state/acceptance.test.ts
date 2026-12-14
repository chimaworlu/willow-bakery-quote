import { describe, expect, it } from 'vitest';
import { coverEndDate } from '../data/dates.ts';
import { formatGBP } from '../data/facts.ts';
import { paymentSchedule } from '../data/quoteText.ts';
import { quoteKey, type Quote } from '../services/pricing.ts';
import type { Answers } from './answers.ts';
import { editDraftFrom, isAccepted, quoteFailed, saveEdit, type PriceState } from './editAnswers.ts';
import { resumeStep } from './resume.ts';
import { STORAGE_KEY, loadDraft, saveDraft, type DraftStorage } from './storage.ts';

const answers: Answers = {
  activity: 'retail-bakery',
  businessName: 'Willow Bakery',
  businessAddress: '24 Willow Lane, Bristol, BS1 4QA',
  contactName: 'Alex Morgan',
  contactEmail: 'alex@willowbakery.example',
  tradingSince: '2023',
  covers: ['public-liability', 'business-equipment'],
  annualTurnoverText: '£180,000',
  annualTurnover: 180000,
  employeesText: '4',
  employees: 4,
  previousClaims: 'no',
  coverStartText: '7 December 2026',
  coverStart: '2026-12-07',
};

const quote: Quote = {
  id: 'QUOTE-FOUR',
  key: quoteKey(answers),
  employees: 4,
  monthlyPrice: 82,
  cover: {
    covers: ['public-liability', 'business-equipment'],
    publicLiabilityLimit: 1_000_000,
    equipmentCover: 15_000,
    equipmentExcess: 250,
    exclusions: ['Stock spoilage'],
    start: '2026-12-07',
  },
  createdAt: '2026-12-07T10:00:00.000Z',
};

const accepted: PriceState = { answers, quote, previousQuote: null, acceptance: { quoteId: quote.id }, purchase: null };

function memoryStorage(initial: Record<string, string> = {}): DraftStorage {
  const data = { ...initial };
  return {
    getItem: (key) => data[key] ?? null,
    setItem: (key, value) => void (data[key] = value),
    removeItem: (key) => void delete data[key],
  };
}

describe('acceptance', () => {
  it('counts only for the quote with the same id', () => {
    expect(isAccepted({ quoteId: quote.id }, quote)).toBe(true);
    expect(isAccepted({ quoteId: quote.id }, { ...quote, id: 'QUOTE-NEW' })).toBe(false);
    expect(isAccepted({ quoteId: quote.id }, null)).toBe(false);
    expect(isAccepted(null, quote)).toBe(false);
  });

  it('an edit that changes answers clears it; an edit with no real change keeps it', () => {
    const changed = saveEdit(accepted, { ...editDraftFrom(answers), employeesText: '3' });
    expect(changed.kind).toBe('changed');
    if (changed.kind === 'changed') {
      expect(changed.state.acceptance).toBeNull();
      expect(changed.state.quote).toBeNull();
    }
    const same = saveEdit(accepted, { ...editDraftFrom(answers), annualTurnoverText: '180000' });
    expect(same).toEqual({ kind: 'unchanged' });
    // Unchanged leaves the state as it was, acceptance included.
    expect(isAccepted(accepted.acceptance, accepted.quote)).toBe(true);
  });

  it('a failed request clears it too', () => {
    expect(quoteFailed(accepted).acceptance).toBeNull();
  });
});

describe('screen 11 facts', () => {
  it('cover ends one year after the start, less a day', () => {
    expect(coverEndDate('2026-12-07')).toBe('2027-12-06');
    expect(coverEndDate('2027-01-01')).toBe('2027-12-31');
    expect(coverEndDate('2028-02-29')).toBe('2029-02-28');
    expect(coverEndDate('2027-03-01')).toBe('2028-02-29');
  });

  it('12 equal monthly payments, the first due at checkout, no extra fees', () => {
    const at82 = paymentSchedule(82);
    expect(at82).toEqual({ instalments: 12, monthly: 82, total: 984, dueToday: 82, remaining: 11, extraFees: 0 });
    const at7350 = paymentSchedule(73.5);
    expect(at7350.total).toBe(882);
    expect(formatGBP(at7350.dueToday)).toBe('£73.50');
  });
});

describe('resume with acceptance', () => {
  it('a ready quote with a matching acceptance resumes at step 11', () => {
    expect(resumeStep(answers, quote, null, { quoteId: quote.id })).toBe('review');
    expect(resumeStep(answers, quote, quote, { quoteId: quote.id })).toBe('review');
  });

  it('otherwise the earlier rules hold', () => {
    expect(resumeStep(answers, quote, null, { quoteId: 'QUOTE-OLD' })).toBe('quote');
    expect(resumeStep(answers, quote, { ...quote, id: 'QUOTE-TWO' }, { quoteId: 'QUOTE-TWO' })).toBe('updated');
    expect(resumeStep(answers, null, quote, { quoteId: quote.id })).toBe('quote');
    expect(resumeStep(answers, null, null, null)).toBe('check');
  });

  it('saves and loads the acceptance with the draft', () => {
    const storage = memoryStorage();
    saveDraft({ step: 'review', ...accepted }, storage);
    expect(loadDraft(storage)?.acceptance).toEqual({ quoteId: quote.id });
  });

  it('a tampered or stale saved acceptance is ignored', () => {
    for (const bad of [{ quoteId: 'QUOTE-SOMETHING-ELSE' }, { quoteId: 42 }, 'yes', true, { id: quote.id }]) {
      const storage = memoryStorage({
        [STORAGE_KEY]: JSON.stringify({ step: 'review', answers, quote, previousQuote: null, acceptance: bad }),
      });
      const draft = loadDraft(storage)!;
      expect(draft.acceptance).toBeNull();
      expect(resumeStep(draft.answers, draft.quote, draft.previousQuote, draft.acceptance)).toBe('quote');
    }
    // An acceptance with no saved quote is dropped as well.
    const noQuote = memoryStorage({
      [STORAGE_KEY]: JSON.stringify({ step: 'review', answers, quote: null, acceptance: { quoteId: quote.id } }),
    });
    expect(loadDraft(noQuote)?.acceptance).toBeNull();
  });
});
