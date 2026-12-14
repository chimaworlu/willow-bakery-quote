import { Button } from '../components/Button.tsx';
import { ACTS, STEPS, stepIndex, type Step } from '../data/steps.ts';

type StepPlaceholderProps = {
  step: Step;
  onBack: (() => void) | null;
  onNext: (() => void) | null;
};

/** Stand-in for a step's real screen until it is built. */
export function StepPlaceholder({ step, onBack, onNext }: StepPlaceholderProps) {
  return (
    <>
      <h1 tabIndex={-1} className="text-h1 text-primary">
        {step.title}
      </h1>
      <p className="mt-md text-body-lg text-secondary">
        Act {step.act}: {ACTS[step.act]}. Step {stepIndex(step.id) + 1} of {STEPS.length}.
      </p>
      <div className="mt-2xl flex flex-col-reverse gap-md sm:flex-row">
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
