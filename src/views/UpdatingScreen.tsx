import { useEffect, useRef, type ReactNode } from 'react';
import { LoadingChecklist } from '../components/LoadingChecklist.tsx';
import { Progress } from '../components/Progress.tsx';
import { formatGBP } from '../data/facts.ts';
import { progressFor } from '../data/steps.ts';
import { requestQuote, type Quote } from '../services/pricing.ts';
import { useAnswers } from '../state/answers.ts';

type UpdatingScreenProps = {
  onUpdated: (quote: Quote) => void;
  onUpdateFailed: () => void;
  /** Says something through the page's polite live region. */
  announce: (message: string) => void;
  banner?: ReactNode;
};

/**
 * Screen 9 (design 9): works out the price again after an edit. No Back
 * while it runs. Success goes to step 10; failure goes back to the quote
 * screen in its "price out of date" form (P6).
 */
export function UpdatingScreen({ onUpdated, onUpdateFailed, announce, banner }: UpdatingScreenProps) {
  const { answers, previousQuote } = useAnswers();
  // Latest callbacks, so the request below runs once without re-subscribing.
  const callbacks = useRef({ onUpdated, onUpdateFailed, announce });
  useEffect(() => {
    callbacks.current = { onUpdated, onUpdateFailed, announce };
  }, [onUpdated, onUpdateFailed, announce]);

  // Start once on arrival. requestQuote shares one request for the same
  // answers, so StrictMode's double effects in dev still make one quote.
  useEffect(() => {
    let mounted = true;
    callbacks.current.announce('Updating your price');
    requestQuote(answers, 'update').then(
      (quote) => {
        if (!mounted) return;
        callbacks.current.announce(`Your price has been updated: ${formatGBP(quote.monthlyPrice)} a month.`);
        callbacks.current.onUpdated(quote);
      },
      () => {
        if (!mounted) return;
        callbacks.current.announce('We could not update your price. Your new answers are saved.');
        callbacks.current.onUpdateFailed();
      },
    );
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const employeesChanged =
    previousQuote !== null && answers.employees !== null && answers.employees !== previousQuote.employees;

  return (
    <LoadingChecklist
      progress={<Progress {...progressFor('updating')!} />}
      banner={banner}
      title="Updating your price"
      intro="We are working out your new price. Your cover has not changed, and your other answers are saved."
      items={[
        employeesChanged ? `Employees updated to ${answers.employees}` : 'Answers updated',
        'Pricing your cover',
        'Checking your cover stays the same',
      ]}
    />
  );
}
