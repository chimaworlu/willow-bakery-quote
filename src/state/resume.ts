import type { StepId } from '../data/steps.ts';
import { validateActivity, validateCovers, validateDetails, validateQuestions } from '../data/validation.ts';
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
