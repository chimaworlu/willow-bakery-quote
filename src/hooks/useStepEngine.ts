import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { FIRST_STEP, isStepId, type StepId } from '../data/steps.ts';

type HistoryState = { step: StepId };

function readStep(state: unknown): StepId | null {
  const step = (state as Partial<HistoryState> | null)?.step;
  return isStepId(step) ? step : null;
}

/**
 * Holds the current step and keeps it in step with browser history.
 *
 * - goTo(step) pushes a history entry, so the browser Back button returns to
 *   the previous step instead of leaving the site. The URL never changes.
 * - goBack() is the same as pressing the browser Back button.
 * - On every step change (not the first load) focus moves to the new h1
 *   inside `headingContainer`, so screen readers announce the new step.
 */
export function useStepEngine(headingContainer: RefObject<HTMLElement | null>) {
  // A reload keeps history.state, so the person stays on the same step.
  const [step, setStep] = useState<StepId>(() => readStep(window.history.state) ?? FIRST_STEP);

  useEffect(() => {
    // Tag the entry we arrived on, so popping back to it restores a step.
    if (!readStep(window.history.state)) {
      window.history.replaceState({ step: FIRST_STEP } satisfies HistoryState, '');
    }

    const onPopState = (event: PopStateEvent) => setStep(readStep(event.state) ?? FIRST_STEP);
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const goTo = useCallback((next: StepId) => {
    window.history.pushState({ step: next } satisfies HistoryState, '');
    setStep(next);
  }, []);

  const goBack = useCallback(() => window.history.back(), []);

  // Compare with the last step we saw rather than counting renders, so
  // StrictMode's double effects in dev do not steal focus on first load.
  const shownStep = useRef(step);
  useEffect(() => {
    if (shownStep.current === step) return;
    shownStep.current = step;
    window.scrollTo({ top: 0 });
    headingContainer.current?.querySelector<HTMLElement>('h1')?.focus();
  }, [step, headingContainer]);

  return { step, goTo, goBack };
}
