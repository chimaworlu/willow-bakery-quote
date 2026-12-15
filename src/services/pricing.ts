import { facts, hasOnlinePrice, type EmployeeCount, type IsoDate } from '../data/facts.ts';
import type { CoverId } from '../data/options.ts';
import type { Answers } from '../state/answers.ts';
import { createSwitch, type DemoSwitch } from './demoSwitch.ts';

/**
 * Fake rating service. Prices come from facts.ts. It answers after about
 * 2.5 seconds, like a real service would, and never makes two quotes for
 * the same answers.
 */

export type Quote = {
  id: string;
  /** The answers this quote was priced for (see quoteKey). */
  key: string;
  employees: EmployeeCount;
  monthlyPrice: number;
  cover: {
    covers: CoverId[];
    publicLiabilityLimit: number | null;
    equipmentCover: number | null;
    equipmentExcess: number | null;
    exclusions: string[];
    start: IsoDate;
  };
  createdAt: string;
};

export class QuoteError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'QuoteError';
  }
}

/**
 * No online price exists for this headcount (only 2 and 4 are priced). Not a
 * service failure: it is never caused or used up by the demo switches.
 */
export class QuoteUnavailableError extends Error {
  readonly employees: number | null;
  constructor(employees: number | null) {
    super(`No online price is available for ${employees ?? 'no'} employees.`);
    this.name = 'QuoteUnavailableError';
    this.employees = employees;
  }
}

export const QUOTE_DELAY_MS = 2500;

/**
 * One key for one set of answers. Uses the parsed values (not the text as
 * typed), so "180000" and "£180,000" price the same, and tidying a field
 * does not count as a change.
 */
export function quoteKey(answers: Answers): string {
  return JSON.stringify([
    answers.activity,
    answers.businessName.trim(),
    answers.businessAddress.trim(),
    answers.contactName.trim(),
    answers.contactEmail.trim().toLowerCase(),
    answers.tradingSince,
    [...answers.covers].sort(),
    answers.annualTurnover,
    answers.employees,
    answers.previousClaims,
    answers.coverStart,
  ]);
}

/** Monthly price for a number of employees, or null when there is no online price. */
export function monthlyPriceFor(employees: number | null): number | null {
  return hasOnlinePrice(employees) ? facts.monthlyPrice[employees] : null;
}

// --- Demo switches: fail the next request of one kind (once) -----------------

export type { DemoSwitch };

/** "Fail the next quote": the first quote (screen 6) only. */
export const demoFailure = createSwitch();
/** "Fail the next price update": price updates after an edit (screen 9) only. */
export const demoUpdateFailure = createSwitch();

/** Why a quote is asked for: the first one (screen 6) or an update after an edit (screen 9). */
export type QuotePurpose = 'quote' | 'update';

const SWITCHES: Record<QuotePurpose, DemoSwitch> = { quote: demoFailure, update: demoUpdateFailure };

// --- Requests ----------------------------------------------------------------

const inFlight = new Map<string, Promise<Quote>>();
const ready = new Map<string, Quote>();
let created = 0;

/** How many quotes this page has made. For tests. */
export function quotesCreated(): number {
  return created;
}

/** Puts back a quote saved in a draft, so the same answers reuse it after a reload. */
export function rememberQuote(quote: Quote): void {
  ready.set(quote.key, quote);
}

/** Forgets every quote and request (Reset demo, tests). */
export function forgetQuotes(): void {
  inFlight.clear();
  ready.clear();
  created = 0;
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function newId(): string {
  const random = globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2);
  return `QUOTE-${random.slice(0, 8).toUpperCase()}`;
}

/**
 * Prices the answers. The same answers while a request is in flight get the
 * same promise; after success they get the stored quote at once. A failure
 * is not stored, so trying again makes one new request.
 *
 * The demo failure switch for this purpose is checked before the stored
 * quote, so it fails even for answers that already have a quote. The other
 * purpose's switch is left alone.
 */
export function requestQuote(
  answers: Answers,
  purpose: QuotePurpose = 'quote',
  delayMs = QUOTE_DELAY_MS,
): Promise<Quote> {
  // Only 2 and 4 employees have a price: anything else is refused at once,
  // before the demo switches are looked at, so it never uses one up.
  if (!hasOnlinePrice(answers.employees)) return Promise.reject(new QuoteUnavailableError(answers.employees));
  const key = quoteKey(answers);
  // Repeated clicks share the request already running, failing or not.
  const pending = inFlight.get(key);
  if (pending) return pending;
  const failSwitch = SWITCHES[purpose];
  if (failSwitch.get()) return track(key, failOnce(key, delayMs, failSwitch));
  const done = ready.get(key);
  if (done) return Promise.resolve(done);
  return track(key, makeQuote(answers, key, delayMs));
}

/** Keeps the request in flight until it settles, so the same answers share it. */
function track(key: string, request: Promise<Quote>): Promise<Quote> {
  inFlight.set(key, request);
  request.then(
    () => inFlight.delete(key),
    () => inFlight.delete(key),
  );
  return request;
}

/**
 * The demo failure: waits the normal delay, then fails. The stored quote for
 * these answers is dropped, so Try again makes one new quote, and the switch
 * turns itself off, so it fails only once.
 */
async function failOnce(key: string, delayMs: number, failSwitch: DemoSwitch): Promise<Quote> {
  await wait(delayMs);
  ready.delete(key);
  failSwitch.set(false);
  throw new QuoteError('The rating service did not answer.');
}

async function makeQuote(answers: Answers, key: string, delayMs: number): Promise<Quote> {
  await wait(delayMs);
  if (!hasOnlinePrice(answers.employees)) throw new QuoteUnavailableError(answers.employees);
  const monthlyPrice = facts.monthlyPrice[answers.employees];
  if (!answers.coverStart) throw new QuoteError('The cover start date is missing.');
  const has = (id: CoverId) => answers.covers.includes(id);
  const quote: Quote = {
    id: newId(),
    key,
    employees: answers.employees,
    monthlyPrice,
    cover: {
      covers: [...answers.covers],
      publicLiabilityLimit: has('public-liability') ? facts.cover.publicLiabilityLimit : null,
      equipmentCover: has('business-equipment') ? facts.cover.equipmentCover : null,
      equipmentExcess: has('business-equipment') ? facts.cover.equipmentExcess : null,
      exclusions: [...facts.cover.exclusions],
      start: answers.coverStart,
    },
    createdAt: new Date().toISOString(),
  };
  ready.set(key, quote);
  created += 1;
  return quote;
}
