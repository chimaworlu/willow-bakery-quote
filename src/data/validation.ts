import { facts } from './facts.ts';
import type { Answers } from '../state/answers.ts';

/** Latest allowed "Trading since" year: the year of facts.today, never the real clock. */
export const LATEST_TRADING_YEAR = Number(facts.today.slice(0, 4));
export const EARLIEST_TRADING_YEAR = 1900;

/** Error messages. FieldError adds a visually hidden "Error: " before each. */
export const MESSAGES = {
  activity: 'Choose what your business does to continue',
  businessName: 'Enter your business name',
  contactEmailMissing: 'Enter your contact email',
  contactEmailFormat: 'Enter a full email address, like name@example.com',
  tradingSinceMissing: 'Enter the year you started trading',
  tradingSinceFormat: 'Enter a 4-digit year, like 2024',
  tradingSinceFuture: `The year cannot be after ${LATEST_TRADING_YEAR}`,
  tradingSinceTooEarly: `Enter a year from ${EARLIEST_TRADING_YEAR}`,
  covers: 'Choose at least one cover',
} as const;

/** Something, then @, then a domain with at least one dot. No spaces. */
export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(value.trim());
}

/** Keeps digits only, at most 4. Used as the person types in "Trading since". */
export function digitsOnly(value: string, max = 4): string {
  return value.replace(/\D/g, '').slice(0, max);
}

export function validateActivity(answers: Pick<Answers, 'activity'>): string | null {
  return answers.activity ? null : MESSAGES.activity;
}

export function validateTradingSince(value: string): string | null {
  const year = value.trim();
  if (!year) return MESSAGES.tradingSinceMissing;
  if (!/^\d{4}$/.test(year)) return MESSAGES.tradingSinceFormat;
  if (Number(year) > LATEST_TRADING_YEAR) return MESSAGES.tradingSinceFuture;
  if (Number(year) < EARLIEST_TRADING_YEAR) return MESSAGES.tradingSinceTooEarly;
  return null;
}

export type DetailsField = 'businessName' | 'contactEmail' | 'tradingSince';
export type DetailsErrors = Partial<Record<DetailsField, string>>;

/** Business name, a valid contact email and a trading year are required. Errors come back in page order. */
export function validateDetails(answers: Pick<Answers, 'businessName' | 'contactEmail' | 'tradingSince'>): DetailsErrors {
  const errors: DetailsErrors = {};
  if (!answers.businessName.trim()) errors.businessName = MESSAGES.businessName;
  if (!answers.contactEmail.trim()) errors.contactEmail = MESSAGES.contactEmailMissing;
  else if (!isValidEmail(answers.contactEmail)) errors.contactEmail = MESSAGES.contactEmailFormat;
  const tradingSince = validateTradingSince(answers.tradingSince);
  if (tradingSince) errors.tradingSince = tradingSince;
  return errors;
}

export function validateCovers(answers: Pick<Answers, 'covers'>): string | null {
  return answers.covers.length > 0 ? null : MESSAGES.covers;
}
