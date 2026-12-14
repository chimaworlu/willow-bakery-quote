import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { FIRST_STEP, STEPS, TRANSIENT_STEPS, isStepId, stepIndex, type StepId } from '../data/steps.ts';

type HistoryState = { step: StepId };

function readStep(state: unknown): StepId | null {
  const step = (state as Partial<HistoryState> | null)?.step;
  return isStepId(step) ? step : null;
}

/**
 * Holds the current step and keeps it in step with browser history.
 *
 * - Starts at `initialStep` (step 1, or where a saved draft resumes). The
 *   steps before it are added to history, so Back works from a resumed step
 *   just as if the person had walked there.
 * - goTo(step) pushes a history entry, so the browser Back button returns to
 *   the previous step instead of leaving the site. The URL never changes.
 * - goBack() is the same as pressing the browser Back button.
 * - On every step change (not the first load) focus moves to the new h1
 *   inside `headingContainer` (or to an element marked data-step-focus),
 *   so screen readers announce the new step.
 */
export function useStepEngine(headingContainer: RefObject<HTMLElement | null>, initialStep: StepId = FIRST_STEP) {
  const [step, setStep] = useState<StepId>(initialStep);

  useEffect(() => {
    // Once per page load (StrictMode runs effects twice in dev): this entry
    // becomes step 1, then one entry per step up to the starting step.
    if (!seeded) {
      seeded = true;
      // Loading steps are a moment, not a place to go back to.
      const path = STEPS.slice(0, stepIndex(initialStep) + 1)
        .map((s) => s.id)
        .filter((id) => id === initialStep || !TRANSIENT_STEPS.has(id));
      window.history.replaceState({ step: path[0] } satisfies HistoryState, '');
      for (const id of path.slice(1)) window.history.pushState({ step: id } satisfies HistoryState, '');
    }

    const onPopState = (event: PopStateEvent) => setStep(readStep(event.state) ?? FIRST_STEP);
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [initialStep]);

  /**
   * Moves to `next`. With replace, the current history entry becomes `next`
   * instead of adding one, so Back skips the step being left (used to leave
   * "Working out your quote" once the quote is ready).
   */
  const goTo = useCallback((next: StepId, options?: { replace?: boolean }) => {
    if (options?.replace) window.history.replaceState({ step: next } satisfies HistoryState, '');
    else window.history.pushState({ step: next } satisfies HistoryState, '');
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
    // A screen can name something else to read first (P6 focuses its error), else the h1.
    const container = headingContainer.current;
    (container?.querySelector<HTMLElement>('[data-step-focus]') ?? container?.querySelector<HTMLElement>('h1'))?.focus();
  }, [step, headingContainer]);

  return { step, goTo, goBack };
}

/** History is seeded once per page load. */
let seeded = false;
