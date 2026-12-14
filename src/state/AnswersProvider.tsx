import { useCallback, useMemo, useState, type ReactNode } from 'react';
import type { Purchase } from '../services/payment.ts';
import { quoteKey, type Quote } from '../services/pricing.ts';
import { AnswersContext, EMPTY_ANSWERS, type Answers } from './answers.ts';
import {
  isAccepted,
  quoteFailed as failed,
  saveEdit as save,
  type Acceptance,
  type EditDraft,
  type PriceState,
} from './editAnswers.ts';

type AnswersProviderProps = {
  /** Answers to start with, e.g. from a saved draft. Empty by default. */
  initial?: Answers;
  initialQuote?: Quote | null;
  initialPreviousQuote?: Quote | null;
  initialAcceptance?: Acceptance | null;
  initialPurchase?: Purchase | null;
  children: ReactNode;
};

/** Holds the answers (and the quotes for them) at app level, so Back and Next never lose anything. */
export function AnswersProvider({
  initial = EMPTY_ANSWERS,
  initialQuote = null,
  initialPreviousQuote = null,
  initialAcceptance = null,
  initialPurchase = null,
  children,
}: AnswersProviderProps) {
  const [state, setState] = useState<PriceState>({
    answers: initial,
    quote: initialQuote,
    previousQuote: initialPreviousQuote,
    acceptance: initialAcceptance,
    purchase: initialPurchase,
  });
  const update = useCallback(
    (patch: Partial<Answers>) => setState((current) => ({ ...current, answers: { ...current.answers, ...patch } })),
    [],
  );
  const replace = useCallback((answers: Answers) => setState((current) => ({ ...current, answers })), []);
  const setQuote = useCallback((quote: Quote | null) => setState((current) => ({ ...current, quote })), []);
  const quoteFailed = useCallback(() => setState(failed), []);
  const setPurchase = useCallback((purchase: Purchase) => setState((current) => ({ ...current, purchase })), []);
  const reset = useCallback((next: PriceState) => setState(next), []);
  const setAccepted = useCallback(
    (accepted: boolean) =>
      setState((current) => ({
        ...current,
        acceptance: accepted && current.quote ? { quoteId: current.quote.id } : null,
      })),
    [],
  );
  // Answers at once (the panel needs the result to stay open, close, or move on).
  const saveEdit = useCallback(
    (draft: EditDraft) => {
      const result = save(state, draft);
      if (result.kind === 'changed') setState(result.state);
      return result;
    },
    [state],
  );

  // If the answers change after a quote exists, that quote no longer applies.
  const quote = state.quote && state.quote.key === quoteKey(state.answers) ? state.quote : null;
  const value = useMemo(
    () => ({
      answers: state.answers,
      update,
      replace,
      quote,
      setQuote,
      previousQuote: state.previousQuote,
      saveEdit,
      quoteFailed,
      acceptance: state.acceptance,
      accepted: isAccepted(state.acceptance, quote),
      setAccepted,
      purchase: state.purchase,
      setPurchase,
      reset,
    }),
    [
      state.answers,
      state.previousQuote,
      state.acceptance,
      state.purchase,
      quote,
      update,
      replace,
      setQuote,
      saveEdit,
      quoteFailed,
      setAccepted,
      setPurchase,
      reset,
    ],
  );
  return <AnswersContext.Provider value={value}>{children}</AnswersContext.Provider>;
}
