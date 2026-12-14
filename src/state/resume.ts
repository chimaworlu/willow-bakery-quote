import type { StepId } from '../data/steps.ts';
import { validateActivity, validateCovers, validateDetails, validateQuestions } from '../data/validation.ts';
import { quoteKey, type Quote } from '../services/pricing.ts';
import type { Answers } from './answers.ts';
import { isAccepted, type Acceptance } from './editAnswers.ts';
import type { Purchase } from '../services/payment.ts';

/**
 * Where to bring someone back to: the first of steps 1 to 5 whose required
 * answers are missing or invalid, or Check answers when all are complete.
 */
export function nextUnfinishedStep(answers: Answers): StepId {
  if (validateActivity(answers)) return 'activity';
  if (Object.keys(validateDetails(answers)).length > 0) return 'details';
  if (validateCovers(answers)) return 'cover';
  if (Object.keys(validateQuestions(answers)).length > 0) return 'questionnaire';
  return 'check';
}

/**
 * Where a saved draft reopens:
 * - a purchase: step 14, the confirmation;
 * when all answers are complete:
 * - an accepted quote, saved during checkout or payment: step 12, checkout
 *   (a payment still running when the page closed was never taken);
 * - a quote for these answers that was accepted: step 11, review and accept;
 * - a quote for these answers and one from before an edit: step 10, the updated quote;
 * - a quote for these answers only: step 7, your quote;
 * - no quote but one from before an edit: step 7 in its "price out of date"
 *   form (P6). A request is never started on load;
 * - neither: Check answers.
 * Otherwise the next unfinished step. A request still running when the
 * page closed was never saved, so it counts as not made.
 */
export function resumeStep(
  answers: Answers,
  quote: Quote | null,
  previousQuote: Quote | null = null,
  acceptance: Acceptance | null = null,
  purchase: Purchase | null = null,
  savedStep: StepId | null = null,
): StepId {
  if (purchase) return 'confirmation';
  const step = nextUnfinishedStep(answers);
  if (step !== 'check') return step;
  if (quote && quote.key === quoteKey(answers)) {
    if (isAccepted(acceptance, quote)) {
      return savedStep === 'checkout' || savedStep === 'processing' ? 'checkout' : 'review';
    }
    return previousQuote ? 'updated' : 'quote';
  }
  return previousQuote ? 'quote' : 'check';
}
