import { createContext, useContext } from 'react';
import type { ActivityId, CoverId } from '../data/options.ts';

/**
 * Everything the person has told us, entered once and reused on every screen.
 * Plain JSON (strings, arrays, null) so it can be saved to localStorage later
 * with JSON.stringify and read back with JSON.parse.
 */
export type Answers = {
  activity: ActivityId | null;
  businessName: string;
  businessAddress: string;
  contactName: string;
  contactEmail: string;
  tradingSince: string;
  covers: CoverId[];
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
};

export type AnswersContextValue = {
  answers: Answers;
  update: (patch: Partial<Answers>) => void;
};

export const AnswersContext = createContext<AnswersContextValue | null>(null);

export function useAnswers(): AnswersContextValue {
  const value = useContext(AnswersContext);
  if (!value) throw new Error('useAnswers must be used inside <AnswersProvider>');
  return value;
}
