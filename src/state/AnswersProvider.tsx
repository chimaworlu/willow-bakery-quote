import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { AnswersContext, EMPTY_ANSWERS, type Answers } from './answers.ts';

type AnswersProviderProps = {
  /** Answers to start with, e.g. from a saved draft. Empty by default. */
  initial?: Answers;
  children: ReactNode;
};

/** Holds the answers at app level, so Back and Next never lose anything. */
export function AnswersProvider({ initial = EMPTY_ANSWERS, children }: AnswersProviderProps) {
  const [answers, setAnswers] = useState<Answers>(initial);
  const update = useCallback((patch: Partial<Answers>) => setAnswers((current) => ({ ...current, ...patch })), []);
  const value = useMemo(() => ({ answers, update, replace: setAnswers }), [answers, update]);
  return <AnswersContext.Provider value={value}>{children}</AnswersContext.Provider>;
}
