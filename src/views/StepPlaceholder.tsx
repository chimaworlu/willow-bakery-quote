import type { ReactNode } from 'react';
import { BannerSlot } from '../components/BannerSlot.tsx';
import { Button } from '../components/Button.tsx';
import { ACTS, STEPS, stepIndex, type Step } from '../data/steps.ts';

type StepPlaceholderProps = {
  step: Step;
  onBack: (() => void) | null;
  onNext: (() => void) | null;
  banner?: ReactNode;
  /** Extra content under the intro line, e.g. the monthly price on step 7. */
  children?: ReactNode;
};

/** Stand-in for a step's real screen until it is built. */
export function StepPlaceholder({ step, onBack, onNext, banner, children }: StepPlaceholderProps) {
  return (
    <>
      <BannerSlot>{banner}</BannerSlot>
      <h1 tabIndex={-1} className="mt-xl text-h1 text-primary first:mt-0">
        {step.title}
      </h1>
      <p className="mt-md text-body-lg text-secondary">
        Act {step.act}: {ACTS[step.act]}. Step {stepIndex(step.id) + 1} of {STEPS.length}.
      </p>
      {children}
      <div className="mt-xl flex flex-col gap-md sm:flex-row">
        {onBack && (
          <Button variant="secondary" onClick={onBack}>
            Back
          </Button>
        )}
        {onNext && <Button onClick={onNext}>Next</Button>}
      </div>
    </>
  );
}
