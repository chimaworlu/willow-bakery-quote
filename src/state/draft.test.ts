import { describe, expect, it } from 'vitest';
import { EMPTY_ANSWERS, hasAnyAnswers, type Answers } from './answers.ts';
import { nextUnfinishedStep } from './resume.ts';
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
    expect(saveDraft({ step: 'questionnaire', answers: complete }, storage)).toBe(true);
    expect(loadDraft(storage)).toEqual({ step: 'questionnaire', answers: complete });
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
    expect(saveDraft({ step: 'activity', answers: complete }, blocked)).toBe(false);
    expect(() => clearDraft(blocked)).not.toThrow();
    expect(resetDraft(blocked).step).toBe('activity');
  });

  it('resetDraft clears storage and returns empty answers at step 1', () => {
    const storage = memoryStorage();
    saveDraft({ step: 'check', answers: complete }, storage);
    const fresh = resetDraft(storage);
    expect(storage.data[STORAGE_KEY]).toBeUndefined();
    expect(fresh).toEqual({ step: 'activity', answers: EMPTY_ANSWERS });
    expect(hasAnyAnswers(fresh.answers)).toBe(false);
    expect(hasAnyAnswers(complete)).toBe(true);
  });
});
