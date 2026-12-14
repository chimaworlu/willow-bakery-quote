import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { quoteKey, type Quote } from '../services/pricing.ts';
import { AnswersContext, EMPTY_ANSWERS, type Answers } from './answers.ts';

type AnswersProviderProps = {
  /** Answers to start with, e.g. from a saved draft. Empty by default. */
  initial?: Answers;
  initialQuote?: Quote | null;
  children: ReactNode;
};

/** Holds the answers (and the quote for them) at app level, so Back and Next never lose anything. */
export function AnswersProvider({ initial = EMPTY_ANSWERS, initialQuote = null, children }: AnswersProviderProps) {
  const [answers, setAnswers] = useState<Answers>(initial);
  const [storedQuote, setQuote] = useState<Quote | null>(initialQuote);
  const update = useCallback((patch: Partial<Answers>) => setAnswers((current) => ({ ...current, ...patch })), []);
  // If the answers change after a quote exists, that quote no longer applies.
  const quote = storedQuote && storedQuote.key === quoteKey(answers) ? storedQuote : null;
  const value = useMemo(
    () => ({ answers, update, replace: setAnswers, quote, setQuote }),
    [answers, update, quote],
  );
  return <AnswersContext.Provider value={value}>{children}</AnswersContext.Provider>;
}
