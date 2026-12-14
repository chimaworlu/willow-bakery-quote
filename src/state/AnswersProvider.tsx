import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { AnswersContext, EMPTY_ANSWERS, type Answers } from './answers.ts';

/** Holds the answers at app level, so Back and Next never lose anything. */
export function AnswersProvider({ children }: { children: ReactNode }) {
  const [answers, setAnswers] = useState<Answers>(EMPTY_ANSWERS);
  const update = useCallback((patch: Partial<Answers>) => setAnswers((current) => ({ ...current, ...patch })), []);
  const value = useMemo(() => ({ answers, update }), [answers, update]);
  return <AnswersContext.Provider value={value}>{children}</AnswersContext.Provider>;
}
