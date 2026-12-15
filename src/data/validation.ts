import { formatDateLong, parseDateInput } from './dates.ts';
import { PRICED_EMPLOYEES, facts, hasOnlinePrice, type IsoDate } from './facts.ts';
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
  annualTurnoverMissing: 'Enter your annual turnover',
  annualTurnoverFormat: 'Enter an amount in whole pounds, like £180,000',
  annualTurnoverZero: 'Enter an amount more than £0',
  employeesFormat: 'Enter a whole number, like 4',
  previousClaims: 'Choose whether you have made a claim before',
  coverStartMissing: 'Enter the date you want cover to start',
  coverStartFormat: 'Enter a real date, like 7 December 2026',
  coverStartPast: `Cover cannot start before ${formatDateLong(facts.today)}`,
  cardNumber: 'Use the test card shown above. This is a demo, so no other card is accepted.',
  expiryMissing: 'Enter the expiry date, like 12/30',
  expiryFormat: 'Enter the expiry date as MM/YY, like 12/30',
  expiryPast: 'This card has expired. Use the test card shown above.',
  cvc: 'Enter the 3-digit security code from the back of the card',
  cardName: 'Enter the name on the card',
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

/** "£180,000", "180,000", "180000" (an optional £, commas between thousands) to a number, else null. */
export function parseWholePounds(text: string): number | null {
  const value = text.trim().replace(/^£\s*/, '');
  if (!/^(\d{1,3}(,\d{3})+|\d+)$/.test(value)) return null;
  return Number(value.replace(/,/g, ''));
}

/** A whole number of people ("4"), else null. Negative, fractional and text all give null. */
export function parseWholeNumber(text: string): number | null {
  const value = text.trim();
  return /^\d+$/.test(value) ? Number(value) : null;
}

export function validateTurnover(text: string): string | null {
  if (!text.trim()) return MESSAGES.annualTurnoverMissing;
  const amount = parseWholePounds(text);
  if (amount === null) return MESSAGES.annualTurnoverFormat;
  if (amount <= 0) return MESSAGES.annualTurnoverZero;
  return null;
}

/**
 * A whole number the brief has no price for: "We can't give an online price
 * for 3 employees. Online prices are available for 2 or 4 employees. Enter 2 or 4."
 */
export function employeesNoPriceMessage(count: number): string {
  const priced = PRICED_EMPLOYEES.join(' or ');
  const people = count === 1 ? '1 employee' : `${count} employees`;
  return `We can't give an online price for ${people}. Online prices are available for ${priced} employees. Enter ${priced}.`;
}

/** Screen 4 and the edit panel: a whole number, and one with an online price (2 or 4). */
export function validateEmployees(text: string): string | null {
  const count = parseWholeNumber(text);
  if (count === null) return MESSAGES.employeesFormat;
  if (!hasOnlinePrice(count)) return employeesNoPriceMessage(count);
  return null;
}

/** Cover can start on facts.today or later, never the real clock. */
export function validateCoverStart(text: string, today: IsoDate = facts.today): string | null {
  if (!text.trim()) return MESSAGES.coverStartMissing;
  const date = parseDateInput(text);
  if (!date) return MESSAGES.coverStartFormat;
  if (date < today) return MESSAGES.coverStartPast;
  return null;
}

export type QuestionsField = 'annualTurnover' | 'employees' | 'previousClaims' | 'coverStart';
export type QuestionsErrors = Partial<Record<QuestionsField, string>>;

/** Screen 4. Errors come back in page order. */
export function validateQuestions(
  answers: Pick<Answers, 'annualTurnoverText' | 'employeesText' | 'previousClaims' | 'coverStartText'>,
): QuestionsErrors {
  const errors: QuestionsErrors = {};
  const turnover = validateTurnover(answers.annualTurnoverText);
  if (turnover) errors.annualTurnover = turnover;
  const employees = validateEmployees(answers.employeesText);
  if (employees) errors.employees = employees;
  if (!answers.previousClaims) errors.previousClaims = MESSAGES.previousClaims;
  const coverStart = validateCoverStart(answers.coverStartText);
  if (coverStart) errors.coverStart = coverStart;
  return errors;
}

/** What the checkout form holds, as typed. Kept in memory only, never saved. */
export type CardDetails = { cardNumber: string; expiry: string; cvc: string; name: string };
export type CardField = keyof CardDetails;
export type CardErrors = Partial<Record<CardField, string>>;

/** The card number without spaces. */
export function cardDigits(text: string): string {
  return text.replace(/\s+/g, '');
}

/** "4242424242424242" to "4242 4242 4242 4242"; anything that is not all digits stays as typed. */
export function formatCardNumber(text: string): string {
  const digits = cardDigits(text);
  return /^\d+$/.test(digits) ? digits.replace(/(\d{4})(?=\d)/g, '$1 ') : text;
}

/** MM/YY that is a real month and not before the month of facts.today. */
export function validateExpiry(text: string, today: IsoDate = facts.today): string | null {
  const value = text.trim();
  if (!value) return MESSAGES.expiryMissing;
  const match = /^(\d{2})\s*\/\s*(\d{2})$/.exec(value);
  if (!match) return MESSAGES.expiryFormat;
  const month = Number(match[1]);
  if (month < 1 || month > 12) return MESSAGES.expiryFormat;
  const [todayYear, todayMonth] = today.split('-').map(Number);
  const year = 2000 + Number(match[2]);
  if (year < todayYear || (year === todayYear && month < todayMonth)) return MESSAGES.expiryPast;
  return null;
}

/** Screen 12. Only the test card is accepted. Errors come back in page order. */
export function validateCard(details: CardDetails, today: IsoDate = facts.today): CardErrors {
  const errors: CardErrors = {};
  if (cardDigits(details.cardNumber) !== cardDigits(facts.testCard.number)) errors.cardNumber = MESSAGES.cardNumber;
  const expiry = validateExpiry(details.expiry, today);
  if (expiry) errors.expiry = expiry;
  if (!/^\d{3}$/.test(details.cvc.trim())) errors.cvc = MESSAGES.cvc;
  if (!details.name.trim()) errors.name = MESSAGES.cardName;
  return errors;
}

/** The form prefilled with the test card from facts.ts. */
export function testCardDetails(): CardDetails {
  const { number, expiry, cvc, name } = facts.testCard;
  return { cardNumber: number, expiry, cvc, name };
}
