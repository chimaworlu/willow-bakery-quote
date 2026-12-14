import { parseDateInput } from '../data/dates.ts';
import { validateQuestions, parseWholeNumber, parseWholePounds, type QuestionsErrors } from '../data/validation.ts';
import { quoteKey, type Quote } from '../services/pricing.ts';
import type { Answers } from './answers.ts';

/**
 * The edit panel (design 8) works on a local copy of these answers, as
 * typed. Nothing reaches the real answers until Save.
 */
export type EditDraft = Pick<Answers, 'annualTurnoverText' | 'employeesText' | 'previousClaims' | 'coverStartText'>;

/** The fields in panel order; the first invalid one gets focus. */
export const EDIT_FIELDS = ['annualTurnover', 'employees', 'previousClaims', 'coverStart'] as const;

export function editDraftFrom(answers: Answers): EditDraft {
  return {
    annualTurnoverText: answers.annualTurnoverText,
    employeesText: answers.employeesText,
    previousClaims: answers.previousClaims,
    coverStartText: answers.coverStartText,
  };
}

/** Same rules and messages as screen 4. */
export function validateEditDraft(draft: EditDraft): QuestionsErrors {
  return validateQuestions(draft);
}

/** The answers with the draft applied, parsed values included. */
export function applyEditDraft(answers: Answers, draft: EditDraft): Answers {
  return {
    ...answers,
    ...draft,
    annualTurnover: parseWholePounds(draft.annualTurnoverText),
    employees: parseWholeNumber(draft.employeesText),
    coverStart: parseDateInput(draft.coverStartText),
  };
}

/** What the store keeps about prices. */
export type PriceState = {
  answers: Answers;
  quote: Quote | null;
  /** The quote before the last edit, kept so the updated price can be shown beside it. */
  previousQuote: Quote | null;
};

export type EditResult =
  | { kind: 'invalid'; errors: QuestionsErrors }
  | { kind: 'unchanged' }
  | { kind: 'changed'; state: PriceState };

/**
 * Saving the edit panel. Invalid: nothing changes (the panel keeps what was
 * typed). No real change (e.g. "180000" for "£180,000"): nothing changes.
 * A real change: new answers, the current quote becomes previousQuote, and
 * there is no current quote until it is worked out again.
 */
export function saveEdit(state: PriceState, draft: EditDraft): EditResult {
  const errors = validateEditDraft(draft);
  if (Object.keys(errors).length > 0) return { kind: 'invalid', errors };
  const answers = applyEditDraft(state.answers, draft);
  if (quoteKey(answers) === quoteKey(state.answers)) return { kind: 'unchanged' };
  return {
    kind: 'changed',
    state: { answers, quote: null, previousQuote: state.quote ?? state.previousQuote },
  };
}

/** A failed quote request leaves no price behind, in the store or the saved draft. */
export function quoteFailed(state: PriceState): PriceState {
  return { ...state, quote: null };
}
