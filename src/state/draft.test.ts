import { describe, expect, it } from 'vitest';
import { EMPTY_ANSWERS, hasAnyAnswers, type Answers } from './answers.ts';
import { quoteKey, type Quote } from '../services/pricing.ts';
import { nextUnfinishedStep, resumeStep } from './resume.ts';
import { STORAGE_KEY, clearDraft, loadDraft, resetDraft, saveDraft, type DraftStorage } from './storage.ts';

const complete: Answers = {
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

function memoryStorage(initial: Record<string, string> = {}): DraftStorage & { data: Record<string, string> } {
  const data = { ...initial };
  return {
    data,
    getItem: (key) => data[key] ?? null,
    setItem: (key, value) => void (data[key] = value),
    removeItem: (key) => void delete data[key],
  };
}

const blocked: DraftStorage = {
  getItem: () => {
    throw new Error('SecurityError');
  },
  setItem: () => {
    throw new Error('QuotaExceededError');
  },
  removeItem: () => {
    throw new Error('SecurityError');
  },
};

describe('next unfinished step', () => {
  it('is the first of steps 1 to 5 with a missing or invalid answer', () => {
    expect(nextUnfinishedStep(EMPTY_ANSWERS)).toBe('activity');
    expect(nextUnfinishedStep({ ...complete, businessName: '' })).toBe('details');
    expect(nextUnfinishedStep({ ...complete, contactEmail: 'alex@willowbakery' })).toBe('details');
    expect(nextUnfinishedStep({ ...complete, covers: [] })).toBe('cover');
    expect(nextUnfinishedStep({ ...complete, employeesText: '5' })).toBe('questionnaire');
    expect(nextUnfinishedStep({ ...complete, previousClaims: null })).toBe('questionnaire');
    // Earlier gaps win over later ones.
    expect(nextUnfinishedStep({ ...complete, activity: null, covers: [] })).toBe('activity');
  });

  it('is Check answers when everything is complete', () => {
    expect(nextUnfinishedStep(complete)).toBe('check');
  });
});

describe('draft storage', () => {
  it('saves and loads answers and the step', () => {
    const storage = memoryStorage();
    expect(saveDraft({ step: 'questionnaire', answers: complete, quote: null, previousQuote: null, acceptance: null, purchase: null }, storage)).toBe(true);
    expect(loadDraft(storage)).toEqual({ step: 'questionnaire', answers: complete, quote: null, previousQuote: null, acceptance: null, purchase: null });
  });

  it('gives null when nothing is saved', () => {
    expect(loadDraft(memoryStorage())).toBeNull();
    expect(loadDraft(null)).toBeNull();
  });

  it('gives null for corrupt data instead of crashing', () => {
    for (const bad of ['{not json', 'null', '42', '"text"', '{"step":"cover"}', '{"answers":7}']) {
      expect(loadDraft(memoryStorage({ [STORAGE_KEY]: bad })), bad).toBeNull();
    }
  });

  it('cleans up wrong or unknown values field by field', () => {
    const storage = memoryStorage({
      [STORAGE_KEY]: JSON.stringify({
        step: 'nowhere',
        answers: { activity: 'pirate', businessName: 42, covers: ['public-liability', 'boats'], employeesText: '4', tradingSince: '20x23' },
      }),
    });
    const draft = loadDraft(storage)!;
    expect(draft.step).toBe('activity');
    expect(draft.answers.activity).toBeNull();
    expect(draft.answers.businessName).toBe('');
    expect(draft.answers.covers).toEqual(['public-liability']);
    expect(draft.answers.employees).toBe(4);
    expect(draft.answers.tradingSince).toBe('2023');
  });

  it('never throws when storage is blocked', () => {
    expect(loadDraft(blocked)).toBeNull();
    expect(saveDraft({ step: 'activity', answers: complete, quote: null, previousQuote: null, acceptance: null, purchase: null }, blocked)).toBe(false);
    expect(() => clearDraft(blocked)).not.toThrow();
    expect(resetDraft(blocked).step).toBe('activity');
  });

  it('resetDraft clears storage and returns empty answers at step 1', () => {
    const storage = memoryStorage();
    saveDraft({ step: 'check', answers: complete, quote: null, previousQuote: null, acceptance: null, purchase: null }, storage);
    const fresh = resetDraft(storage);
    expect(storage.data[STORAGE_KEY]).toBeUndefined();
    expect(fresh).toEqual({ step: 'activity', answers: EMPTY_ANSWERS, quote: null, previousQuote: null, acceptance: null, purchase: null });
    expect(hasAnyAnswers(fresh.answers)).toBe(false);
    expect(hasAnyAnswers(complete)).toBe(true);
  });
});

describe('resume with a quote', () => {
  const quote: Quote = {
    id: 'QUOTE-TEST',
    key: quoteKey(complete),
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

  it('a ready quote resumes at step 7; complete answers without one at Check answers', () => {
    expect(resumeStep(complete, quote)).toBe('quote');
    expect(resumeStep(complete, null)).toBe('check');
  });

  it('a quote for answers that have since changed is ignored', () => {
    expect(resumeStep({ ...complete, employeesText: '4', employees: 4 }, quote)).toBe('check');
    expect(resumeStep({ ...complete, covers: [] }, quote)).toBe('cover');
  });

  it('saves and loads the quote with the draft', () => {
    const storage = memoryStorage();
    saveDraft({ step: 'quote', answers: complete, quote, previousQuote: null, acceptance: null, purchase: null }, storage);
    expect(loadDraft(storage)).toEqual({ step: 'quote', answers: complete, quote, previousQuote: null, acceptance: null, purchase: null });
  });

  it('a request that was still loading was never saved, so it counts as not made', () => {
    const storage = memoryStorage();
    saveDraft({ step: 'generating', answers: complete, quote: null, previousQuote: null, acceptance: null, purchase: null }, storage);
    const draft = loadDraft(storage)!;
    expect(resumeStep(draft.answers, draft.quote)).toBe('check');
  });

  it('drops a corrupt, tampered or stale quote but keeps the answers', () => {
    for (const bad of [
      'nonsense',
      { ...quote, monthlyPrice: 1 },
      { ...quote, employees: 9 },
      { ...quote, key: 'other answers' },
      { ...quote, cover: null },
    ]) {
      const storage = memoryStorage({ [STORAGE_KEY]: JSON.stringify({ step: 'quote', answers: complete, quote: bad }) });
      const draft = loadDraft(storage)!;
      expect(draft.quote).toBeNull();
      expect(draft.answers).toEqual(complete);
    }
  });
});
