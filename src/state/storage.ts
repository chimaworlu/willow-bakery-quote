import { parseDateInput } from '../data/dates.ts';
import { facts, hasOnlinePrice } from '../data/facts.ts';
import { ACTIVITY_OPTIONS, CLAIMS_OPTIONS, COVER_OPTIONS } from '../data/options.ts';
import { FIRST_STEP, isStepId, type StepId } from '../data/steps.ts';
import { parseWholeNumber, parseWholePounds } from '../data/validation.ts';
import { quoteKey, type Quote } from '../services/pricing.ts';
import { EMPTY_ANSWERS, type Answers } from './answers.ts';
import type { Purchase } from '../services/payment.ts';
import type { Acceptance } from './editAnswers.ts';

/** Bump the version in the key if the saved shape ever changes. */
export const STORAGE_KEY = 'willow-quote-v1';

export type Draft = {
  step: StepId;
  answers: Answers;
  quote: Quote | null;
  previousQuote: Quote | null;
  acceptance: Acceptance | null;
  /** The demo purchase. Only its last 4 card digits are kept: never the card details. */
  purchase: Purchase | null;
};

/** A saved purchase only if it is whole and is for the saved quote at its price. */
export function sanitizePurchase(raw: unknown, quote: Quote | null): Purchase | null {
  if (!raw || typeof raw !== 'object' || !quote) return null;
  const p = raw as Record<string, unknown>;
  if (
    p.policyRef !== facts.policyRef ||
    p.receiptNumber !== facts.receiptNumber ||
    p.quoteId !== quote.id ||
    p.amount !== quote.monthlyPrice ||
    typeof p.last4 !== 'string' ||
    !/^\d{4}$/.test(p.last4) ||
    typeof p.paidAt !== 'string'
  ) {
    return null;
  }
  return {
    policyRef: facts.policyRef,
    receiptNumber: facts.receiptNumber,
    quoteId: quote.id,
    amount: quote.monthlyPrice,
    last4: p.last4,
    paidAt: p.paidAt as Purchase['paidAt'],
  };
}

/** A saved acceptance only if it names the saved quote; anything else (tampered, stale) is dropped. */
export function sanitizeAcceptance(raw: unknown, quote: Quote | null): Acceptance | null {
  if (!raw || typeof raw !== 'object') return null;
  const { quoteId } = raw as Record<string, unknown>;
  return typeof quoteId === 'string' && quote !== null && quoteId === quote.id ? { quoteId } : null;
}

/** The bits of Storage we use, so tests can pass a fake. */
export type DraftStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/** window.localStorage, or null when there is none or it is blocked. */
function browserStorage(): DraftStorage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}

const text = (value: unknown) => (typeof value === 'string' ? value : '');
const oneOf = <T extends string>(value: unknown, allowed: readonly { id: T }[]): T | null =>
  allowed.find((option) => option.id === value)?.id ?? null;

/**
 * Rebuilds answers from whatever was stored, field by field. Unknown or
 * wrong-typed values fall back to empty, and parsed values are worked out
 * again from the text, so a tampered or old draft cannot break the app.
 */
export function sanitizeAnswers(raw: unknown): Answers {
  const source = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const covers = Array.isArray(source.covers) ? source.covers : [];
  const annualTurnoverText = text(source.annualTurnoverText);
  const employeesText = text(source.employeesText);
  const coverStartText = text(source.coverStartText);
  return {
    ...EMPTY_ANSWERS,
    activity: oneOf(source.activity, ACTIVITY_OPTIONS),
    businessName: text(source.businessName),
    businessAddress: text(source.businessAddress),
    contactName: text(source.contactName),
    contactEmail: text(source.contactEmail),
    tradingSince: text(source.tradingSince).replace(/\D/g, '').slice(0, 4),
    covers: COVER_OPTIONS.map((option) => option.id).filter((id) => covers.includes(id)),
    annualTurnoverText,
    annualTurnover: parseWholePounds(annualTurnoverText),
    employeesText,
    employees: parseWholeNumber(employeesText),
    previousClaims: oneOf(source.previousClaims, CLAIMS_OPTIONS),
    coverStartText,
    coverStart: parseDateInput(coverStartText),
  };
}

const isNumberOrNull = (value: unknown) => value === null || (typeof value === 'number' && Number.isFinite(value));

/**
 * A saved quote, if it is whole and was priced for these answers (any
 * answers when `answers` is null, for the quote before an edit); else null.
 * Never trusts the stored price: it must match facts.ts for the employees.
 */
export function sanitizeQuote(raw: unknown, answers: Answers | null): Quote | null {
  if (!raw || typeof raw !== 'object') return null;
  const q = raw as Record<string, unknown>;
  const cover = (q.cover && typeof q.cover === 'object' ? q.cover : null) as Record<string, unknown> | null;
  const employees = q.employees;
  if (
    typeof q.id !== 'string' ||
    typeof q.key !== 'string' ||
    (answers !== null && q.key !== quoteKey(answers)) ||
    typeof employees !== 'number' ||
    !hasOnlinePrice(employees) ||
    q.monthlyPrice !== facts.monthlyPrice[employees] ||
    typeof q.createdAt !== 'string' ||
    !cover ||
    !Array.isArray(cover.covers) ||
    !Array.isArray(cover.exclusions) ||
    !isNumberOrNull(cover.publicLiabilityLimit) ||
    !isNumberOrNull(cover.equipmentCover) ||
    !isNumberOrNull(cover.equipmentExcess) ||
    typeof cover.start !== 'string'
  ) {
    return null;
  }
  return raw as Quote;
}

/** The saved draft, or null when there is none, storage is blocked or the data is corrupt. */
export function loadDraft(storage: DraftStorage | null = browserStorage()): Draft | null {
  try {
    const stored = storage?.getItem(STORAGE_KEY);
    if (!stored) return null;
    const parsed: unknown = JSON.parse(stored);
    if (!parsed || typeof parsed !== 'object' || !('answers' in parsed)) return null;
    const { step, answers, quote, previousQuote, acceptance, purchase } = parsed as Record<string, unknown>;
    if (!answers || typeof answers !== 'object') return null;
    const clean = sanitizeAnswers(answers);
    const cleanQuote = sanitizeQuote(quote, clean);
    return {
      step: isStepId(step) ? step : FIRST_STEP,
      answers: clean,
      quote: cleanQuote,
      // Priced for the answers before an edit, so it is not checked against today's answers.
      previousQuote: sanitizeQuote(previousQuote, null),
      acceptance: sanitizeAcceptance(acceptance, cleanQuote),
      purchase: sanitizePurchase(purchase, cleanQuote),
    };
  } catch {
    return null;
  }
}

/** Saves the draft. Returns false (and never throws) when storage is blocked or full. */
export function saveDraft(draft: Draft, storage: DraftStorage | null = browserStorage()): boolean {
  try {
    if (!storage) return false;
    storage.setItem(STORAGE_KEY, JSON.stringify(draft));
    return true;
  } catch {
    return false;
  }
}

/** Forgets the saved draft. Never throws. */
export function clearDraft(storage: DraftStorage | null = browserStorage()): void {
  try {
    storage?.removeItem(STORAGE_KEY);
  } catch {
    // Nothing to do: a blocked store has nothing saved in it either.
  }
}

/**
 * Starts over: removes the saved draft and returns a fresh, empty draft at
 * step 1 for the caller to put in place (answers store and step).
 */
export function resetDraft(storage: DraftStorage | null = browserStorage()): Draft {
  clearDraft(storage);
  return { step: FIRST_STEP, answers: { ...EMPTY_ANSWERS, covers: [] }, quote: null, previousQuote: null, acceptance: null, purchase: null };
}
