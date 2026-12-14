import { Button } from './Button.tsx';

type FormActionsProps = {
  /** Omit on the first step: there is nothing to go back to. */
  onBack?: (() => void) | null;
  continueLabel?: string;
  /** Shows "Start a new quote" after Continue (P4, when a saved draft was resumed). */
  onStartAgain?: (() => void) | null;
};

/**
 * Back and Continue under a form. Continue submits the form, so Enter in a
 * field does the same. Phone: full width, Back above Continue (as in M3).
 */
export function FormActions({ onBack, continueLabel = 'Continue', onStartAgain }: FormActionsProps) {
  return (
    <div className="mt-xl flex flex-col gap-md sm:flex-row sm:items-center">
      {onBack && (
        <Button variant="secondary" onClick={onBack}>
          Back
        </Button>
      )}
      <Button type="submit">{continueLabel}</Button>
      {onStartAgain && (
        <Button variant="tertiary" onClick={onStartAgain} className="self-center sm:ml-sm sm:self-auto">
          Start a new quote
        </Button>
      )}
    </div>
  );
}
