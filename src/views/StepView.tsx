import { getStep, type StepId } from '../data/steps.ts';
import { ActivityScreen } from './ActivityScreen.tsx';
import { CoverScreen } from './CoverScreen.tsx';
import { DetailsScreen } from './DetailsScreen.tsx';
import { StepPlaceholder } from './StepPlaceholder.tsx';

type StepViewProps = {
  step: StepId;
  onBack: (() => void) | null;
  onNext: (() => void) | null;
};

/**
 * Picks the view for the current step. Each real screen replaces its
 * placeholder here as it is built; the `never` check makes a missing step a
 * type error.
 */
export function StepView({ step, onBack, onNext }: StepViewProps) {
  const props = { step: getStep(step), onBack, onNext };
  const screen = { onBack, onNext: onNext ?? (() => {}) };

  switch (step) {
    // Act 1: Get a price
    case 'activity':
      return <ActivityScreen {...screen} />;
    case 'details':
      return <DetailsScreen {...screen} />;
    case 'cover':
      return <CoverScreen {...screen} />;
    case 'questionnaire':
      return <StepPlaceholder {...props} />;
    case 'check':
      return <StepPlaceholder {...props} />;
    case 'generating':
      return <StepPlaceholder {...props} />;
    // Act 2: Fix the mistake
    case 'quote':
      return <StepPlaceholder {...props} />;
    case 'updating':
      return <StepPlaceholder {...props} />;
    case 'updated':
      return <StepPlaceholder {...props} />;
    // Act 3: Pay
    case 'review':
      return <StepPlaceholder {...props} />;
    case 'checkout':
      return <StepPlaceholder {...props} />;
    case 'processing':
      return <StepPlaceholder {...props} />;
    case 'confirmation':
      return <StepPlaceholder {...props} />;
    default: {
      const missing: never = step;
      throw new Error(`No view for step ${String(missing)}`);
    }
  }
}
