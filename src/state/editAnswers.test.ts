import { describe, expect, it } from 'vitest';
import { MESSAGES } from '../data/validation.ts';
import { quoteKey, type Quote } from '../services/pricing.ts';
import type { Answers } from './answers.ts';
import { editDraftFrom, quoteFailed, saveEdit, type PriceState } from './editAnswers.ts';
import { loadDraft, saveDraft, type DraftStorage } from './storage.ts';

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
  employeesText: '2',
  employees: 2,
  previousClaims: 'no',
  coverStartText: '7 December 2026',
  coverStart: '2026-12-07',
};

const quote: Quote = {
  id: 'QUOTE-TWO',
  key: quoteKey(answers),
  employees: 2,
  monthlyPrice: 65,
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

const state: PriceState = { answers, quote, previousQuote: null, acceptance: null, purchase: null };

function memoryStorage(): DraftStorage {
  const data: Record<string, string> = {};
  return {
    getItem: (key) => data[key] ?? null,
    setItem: (key, value) => void (data[key] = value),
    removeItem: (key) => void delete data[key],
  };
}

describe('edit panel', () => {
  it('Save with no real change changes nothing (tidied text counts as the same)', () => {
    expect(saveEdit(state, editDraftFrom(answers))).toEqual({ kind: 'unchanged' });
    const retyped = { ...editDraftFrom(answers), annualTurnoverText: '180000', coverStartText: '07/12/2026' };
    expect(saveEdit(state, retyped)).toEqual({ kind: 'unchanged' });
  });

  it('Save with a change updates the answers, keeps the old quote as previousQuote and clears the quote', () => {
    const result = saveEdit(state, { ...editDraftFrom(answers), employeesText: '4' });
    expect(result.kind).toBe('changed');
    if (result.kind !== 'changed') return;
    expect(result.state.answers.employeesText).toBe('4');
    expect(result.state.answers.employees).toBe(4);
    expect(result.state.answers.businessName).toBe('Willow Bakery');
    expect(result.state.quote).toBeNull();
    expect(result.state.previousQuote).toBe(quote);
  });

  it('invalid employees give the right message and keep what was typed', () => {
    for (const typed of ['', '-1', '2.5', 'four']) {
      const draft = { ...editDraftFrom(answers), employeesText: typed };
      const result = saveEdit(state, draft);
      expect(result).toEqual({ kind: 'invalid', errors: { employees: MESSAGES.employeesFormat } });
      expect(draft.employeesText).toBe(typed);
    }
    for (const typed of ['1', '5']) {
      const result = saveEdit(state, { ...editDraftFrom(answers), employeesText: typed });
      expect(result).toEqual({ kind: 'invalid', errors: { employees: MESSAGES.employeesRange } });
    }
    expect(MESSAGES.employeesFormat).toBe('Enter a whole number, like 4');
    expect(MESSAGES.employeesRange).toBe('We can only price 2 to 4 employees');
  });

  it('Cancel or Escape discards: the draft is a copy, so the answers and the £65 quote stay', () => {
    const draft = editDraftFrom(answers);
    draft.employeesText = '4';
    draft.annualTurnoverText = '£1';
    // Closing without Save never calls saveEdit, so nothing below has moved.
    expect(answers.employeesText).toBe('2');
    expect(state.quote?.monthlyPrice).toBe(65);
    expect(editDraftFrom(answers).employeesText).toBe('2');
  });
});

describe('quote failure', () => {
  it('clears the quote, also from the saved draft, and keeps the previous quote', () => {
    const before: PriceState = { answers, quote, previousQuote: quote, acceptance: null, purchase: null };
    const after = quoteFailed(before);
    expect(after.quote).toBeNull();
    expect(after.previousQuote).toBe(quote);

    const storage = memoryStorage();
    saveDraft({ step: 'generating', answers, quote: before.quote, previousQuote: null, acceptance: null, purchase: null }, storage);
    expect(loadDraft(storage)?.quote).not.toBeNull();
    saveDraft({ step: 'generating', ...after }, storage);
    expect(loadDraft(storage)?.quote).toBeNull();
    expect(loadDraft(storage)?.previousQuote).toEqual(quote);
  });

  it('keeps previousQuote in the saved draft even though it was priced for other answers', () => {
    const changed = saveEdit(state, { ...editDraftFrom(answers), employeesText: '4' });
    if (changed.kind !== 'changed') throw new Error('expected a change');
    const storage = memoryStorage();
    saveDraft({ step: 'updating', ...changed.state }, storage);
    const loaded = loadDraft(storage)!;
    expect(loaded.quote).toBeNull();
    expect(loaded.previousQuote).toEqual(quote);
    expect(loaded.answers.employees).toBe(4);
  });
});
