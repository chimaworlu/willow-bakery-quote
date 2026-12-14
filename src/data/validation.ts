import type { Answers } from '../state/answers.ts';

/** Error messages, worded as in the designs (P1, P2). */
export const MESSAGES = {
  activity: 'Error: choose what your business does to continue.',
  businessName: 'Error: enter your business name',
  contactEmailMissing: 'Error: enter your contact email',
  contactEmailFormat: 'Error: enter a full email address, like name@example.com',
  covers: 'Error: choose at least one type of cover to continue.',
} as const;

/** Something, then @, then a domain with at least one dot. No spaces. */
export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(value.trim());
}

export function validateActivity(answers: Pick<Answers, 'activity'>): string | null {
  return answers.activity ? null : MESSAGES.activity;
}

export type DetailsErrors = Partial<Record<'businessName' | 'contactEmail', string>>;

/** Business name and a valid contact email are required. Errors come back in page order. */
export function validateDetails(answers: Pick<Answers, 'businessName' | 'contactEmail'>): DetailsErrors {
  const errors: DetailsErrors = {};
  if (!answers.businessName.trim()) errors.businessName = MESSAGES.businessName;
  if (!answers.contactEmail.trim()) errors.contactEmail = MESSAGES.contactEmailMissing;
  else if (!isValidEmail(answers.contactEmail)) errors.contactEmail = MESSAGES.contactEmailFormat;
  return errors;
}

export function validateCovers(answers: Pick<Answers, 'covers'>): string | null {
  return answers.covers.length > 0 ? null : MESSAGES.covers;
}
