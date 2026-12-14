import { createContext, useContext } from 'react';
import type { IsoDate } from '../data/facts.ts';
import type { ActivityId, ClaimsId, CoverId } from '../data/options.ts';
import type { Quote } from '../services/pricing.ts';
import type { Purchase } from '../services/payment.ts';
import type { Acceptance, EditDraft, EditResult, PriceState } from './editAnswers.ts';

/**
 * Everything the person has told us, entered once and reused on every screen.
 * Plain JSON (strings, numbers, arrays, null) so it saves to localStorage as is.
 *
 * Fields that are typed keep the text exactly as typed (`...Text`), so an
 * invalid entry is never lost, plus the parsed value (number or ISO date)
 * when the text can be read, or null.
 */
export type Answers = {
  activity: ActivityId | null;
  businessName: string;
  businessAddress: string;
  contactName: string;
  contactEmail: string;
  tradingSince: string;
  covers: CoverId[];
  annualTurnoverText: string;
  annualTurnover: number | null;
  employeesText: string;
  employees: number | null;
  previousClaims: ClaimsId | null;
  coverStartText: string;
  coverStart: IsoDate | null;
};

/** No saved profile: every field starts empty. */
export const EMPTY_ANSWERS: Answers = {
  activity: null,
  businessName: '',
  businessAddress: '',
  contactName: '',
  contactEmail: '',
  tradingSince: '',
  covers: [],
  annualTurnoverText: '',
  annualTurnover: null,
  employeesText: '',
  employees: null,
  previousClaims: null,
  coverStartText: '',
  coverStart: null,
};

/** True once anything at all has been answered. */
export function hasAnyAnswers(answers: Answers): boolean {
  return (Object.keys(EMPTY_ANSWERS) as (keyof Answers)[]).some(
    (key) => JSON.stringify(answers[key]) !== JSON.stringify(EMPTY_ANSWERS[key]),
  );
}

export type AnswersContextValue = {
  answers: Answers;
  update: (patch: Partial<Answers>) => void;
  /** Swap in a whole set of answers, e.g. empty ones after "Start a new quote". */
  replace: (answers: Answers) => void;
  /**
   * The quote for the current answers, or null. A quote priced for other
   * answers (they changed since) is never returned: it is discarded.
   */
  quote: Quote | null;
  setQuote: (quote: Quote | null) => void;
  /** The quote from before the last edit (design 10 shows it beside the new price). */
  previousQuote: Quote | null;
  /** Saves the edit panel. See saveEdit in editAnswers.ts. */
  saveEdit: (draft: EditDraft) => EditResult;
  /** A quote request failed: drop the current quote. */
  quoteFailed: () => void;
  /** The raw acceptance, for saving. Use `accepted` to know if it counts. */
  acceptance: Acceptance | null;
  /** True only when the current quote is the one accepted. */
  accepted: boolean;
  /** Tick or untick "I have read and accept this quote" for the current quote. */
  setAccepted: (accepted: boolean) => void;
  /** The demo purchase, once paid. */
  purchase: Purchase | null;
  setPurchase: (purchase: Purchase) => void;
  /** Replaces everything at once (Start again, Reset demo). */
  reset: (state: PriceState) => void;
};

export const AnswersContext = createContext<AnswersContextValue | null>(null);

export function useAnswers(): AnswersContextValue {
  const value = useContext(AnswersContext);
  if (!value) throw new Error('useAnswers must be used inside <AnswersProvider>');
  return value;
}
