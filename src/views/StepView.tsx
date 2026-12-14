import type { ReactNode } from 'react';
import { getStep, type EditSection, type StepId } from '../data/steps.ts';
import { formatGBP } from '../data/facts.ts';
import type { Quote } from '../services/pricing.ts';
import { ActivityScreen } from './ActivityScreen.tsx';
import { CheckAnswersScreen } from './CheckAnswersScreen.tsx';
import { CoverScreen } from './CoverScreen.tsx';
import { DetailsScreen } from './DetailsScreen.tsx';
import { GeneratingScreen } from './GeneratingScreen.tsx';
import { QuestionnaireScreen } from './QuestionnaireScreen.tsx';
import { StepPlaceholder } from './StepPlaceholder.tsx';

type StepViewProps = {
  step: StepId;
  onBack: (() => void) | null;
  onNext: (() => void) | null;
  onEdit: (section: EditSection) => void;
  /** Notice under the progress bar (Welcome back, Saved). */
  banner?: ReactNode;
  onStartAgain?: (() => void) | null;
  quote: Quote | null;
  onQuoteReady: (quote: Quote) => void;
  onCheckAnswers: () => void;
  announce: (message: string) => void;
};

/**
 * Picks the view for the current step. Each real screen replaces its
 * placeholder here as it is built; the `never` check makes a missing step a
 * type error.
 */
export function StepView({
  step,
  onBack,
  onNext,
  onEdit,
  banner,
  onStartAgain,
  quote,
  onQuoteReady,
  onCheckAnswers,
  announce,
}: StepViewProps) {
  const props = { step: getStep(step), onBack, onNext, banner };
  const screen = { onBack, onNext: onNext ?? (() => {}), banner, onStartAgain };

  switch (step) {
    // Act 1: Get a price
    case 'activity':
      return <ActivityScreen {...screen} />;
    case 'details':
      return <DetailsScreen {...screen} />;
    case 'cover':
      return <CoverScreen {...screen} />;
    case 'questionnaire':
      return <QuestionnaireScreen {...screen} />;
    case 'check':
      return <CheckAnswersScreen {...screen} onEdit={onEdit} />;
    case 'generating':
      return (
        <GeneratingScreen
          onQuoteReady={onQuoteReady}
          onCheckAnswers={onCheckAnswers}
          announce={announce}
          banner={banner}
        />
      );
    // Act 2: Fix the mistake
    case 'quote':
      // Placeholder for now, but shows the price so the quote can be seen working.
      return (
        <StepPlaceholder {...props}>
          {quote ? (
            <p className="mt-xl">
              <span className="block text-small text-muted">Your monthly price</span>
              <span className="text-price text-primary">{formatGBP(quote.monthlyPrice)}</span>
              <span className="text-body text-secondary"> a month</span>
            </p>
          ) : (
            <p className="mt-xl text-body text-secondary">
              There is no quote for your current answers yet. Go back to Check your answers to get one.
            </p>
          )}
        </StepPlaceholder>
      );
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
