import type { StepId } from '../data/steps.ts';
import { validateActivity, validateCovers, validateDetails, validateQuestions } from '../data/validation.ts';
import { quoteKey, type Quote } from '../services/pricing.ts';
import type { Answers } from './answers.ts';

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
 * Where a saved draft reopens: step 7 when it has a quote for these answers,
 * otherwise the next unfinished step (Check answers when all are complete).
 * A quote that was still being worked out was never saved, so it counts as
 * not made.
 */
export function resumeStep(answers: Answers, quote: Quote | null): StepId {
  const step = nextUnfinishedStep(answers);
  return step === 'check' && quote && quote.key === quoteKey(answers) ? 'quote' : step;
}
