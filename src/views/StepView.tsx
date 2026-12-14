import type { ReactNode } from 'react';
import type { EditSection, StepId } from '../data/steps.ts';
import type { CardDetails } from '../data/validation.ts';
import type { Purchase } from '../services/payment.ts';
import type { Quote } from '../services/pricing.ts';
import { ActivityScreen } from './ActivityScreen.tsx';
import { CheckoutScreen } from './CheckoutScreen.tsx';
import { ConfirmationScreen } from './ConfirmationScreen.tsx';
import { CheckAnswersScreen } from './CheckAnswersScreen.tsx';
import { CoverScreen } from './CoverScreen.tsx';
import { DetailsScreen } from './DetailsScreen.tsx';
import { GeneratingScreen } from './GeneratingScreen.tsx';
import { QuoteScreen } from './QuoteScreen.tsx';
import { ReviewScreen } from './ReviewScreen.tsx';
import { UpdatedScreen } from './UpdatedScreen.tsx';
import { UpdatingScreen } from './UpdatingScreen.tsx';
import { QuestionnaireScreen } from './QuestionnaireScreen.tsx';

type StepViewProps = {
  step: StepId;
  onBack: (() => void) | null;
  onNext: (() => void) | null;
  onEdit: (section: EditSection) => void;
  /** Notice under the progress bar (Welcome back, Saved). */
  banner?: ReactNode;
  onStartAgain?: (() => void) | null;
  onQuoteReady: (quote: Quote) => void;
  onCheckAnswers: () => void;
  announce: (message: string) => void;
  onReviewAndBuy: () => void;
  onTryAgain: () => void;
  onEditAnswers: () => void;
  onUpdated: (quote: Quote) => void;
  onUpdateFailed: () => void;
  onContinueToPayment: () => void;
  cardDetails: CardDetails;
  onCardDetailsChange: (details: CardDetails) => void;
  paymentFailed: boolean;
  onPay: () => void;
  onPaid: (purchase: Purchase) => void;
  onPayFailed: () => void;
  /** Start again from the confirmation: clears everything and goes to step 1. */
  onStartOver: () => void;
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
  onQuoteReady,
  onCheckAnswers,
  announce,
  onReviewAndBuy,
  onTryAgain,
  onEditAnswers,
  onUpdated,
  onUpdateFailed,
  onContinueToPayment,
  cardDetails,
  onCardDetailsChange,
  paymentFailed,
  onPay,
  onPaid,
  onPayFailed,
  onStartOver,
}: StepViewProps) {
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
      return (
        <QuoteScreen
          onReviewAndBuy={onReviewAndBuy}
          onCheckAnswers={onCheckAnswers}
          onTryAgain={onTryAgain}
          banner={banner}
        />
      );
    case 'updating':
      return (
        <UpdatingScreen onUpdated={onUpdated} onUpdateFailed={onUpdateFailed} announce={announce} banner={banner} />
      );
    case 'updated':
      return (
        <UpdatedScreen
          onReviewAndAccept={onReviewAndBuy}
          onEditAnswers={onEditAnswers}
          onCheckAnswers={onCheckAnswers}
          banner={banner}
        />
      );
    // Act 3: Pay
    case 'review':
      return (
        <ReviewScreen
          onContinue={onContinueToPayment}
          onEditAnswers={onEditAnswers}
          onCheckAnswers={onCheckAnswers}
          banner={banner}
        />
      );
    case 'checkout':
    case 'processing':
      return (
        <CheckoutScreen
          mode={step}
          details={cardDetails}
          onDetailsChange={onCardDetailsChange}
          failed={paymentFailed}
          onPay={onPay}
          onPaid={onPaid}
          onPayFailed={onPayFailed}
          onBack={onBack}
          announce={announce}
          banner={banner}
        />
      );
    case 'confirmation':
      return <ConfirmationScreen onStartAgain={onStartOver} banner={banner} />;
    default: {
      const missing: never = step;
      throw new Error(`No view for step ${String(missing)}`);
    }
  }
}
