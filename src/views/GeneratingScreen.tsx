import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Alert } from '../components/Alert.tsx';
import { BannerSlot } from '../components/BannerSlot.tsx';
import { Button } from '../components/Button.tsx';
import { LoadingChecklist } from '../components/LoadingChecklist.tsx';
import { Progress } from '../components/Progress.tsx';
import { formatGBP } from '../data/facts.ts';
import { PROBLEM_TITLES, documentTitle, progressFor } from '../data/steps.ts';
import { requestQuote, type Quote } from '../services/pricing.ts';
import { useAnswers } from '../state/answers.ts';

type GeneratingScreenProps = {
  onQuoteReady: (quote: Quote) => void;
  onCheckAnswers: () => void;
  /** Says something through the page's polite live region. */
  announce: (message: string) => void;
  banner?: ReactNode;
};

type Status = 'loading' | 'retrying' | 'failed';

/** Screen 6 (designs 6 and P5): works out the quote, or explains that it could not. */
export function GeneratingScreen({ onQuoteReady, onCheckAnswers, announce, banner }: GeneratingScreenProps) {
  const { answers, quoteFailed } = useAnswers();
  const [status, setStatus] = useState<Status>('loading');
  const headingRef = useRef<HTMLHeadingElement>(null);
  const mounted = useRef(true);
  // Latest callbacks, so the request below runs once without re-subscribing.
  const callbacks = useRef({ onQuoteReady, announce, quoteFailed });
  useEffect(() => {
    callbacks.current = { onQuoteReady, announce, quoteFailed };
  }, [onQuoteReady, announce, quoteFailed]);

  function run() {
    return requestQuote(answers, 'quote').then(
      (quote) => {
        if (!mounted.current) return;
        callbacks.current.announce(`Your quote is ready: ${formatGBP(quote.monthlyPrice)} a month.`);
        callbacks.current.onQuoteReady(quote);
      },
      () => {
        if (!mounted.current) return;
        // No price may survive a failure: not in the store, not in the saved draft.
        callbacks.current.quoteFailed();
        callbacks.current.announce('We could not work out your quote. Your answers are saved.');
        setStatus('failed');
      },
    );
  }

  // Start once on arrival. requestQuote shares one request for the same
  // answers, so StrictMode's double effects in dev still make one quote.
  useEffect(() => {
    mounted.current = true;
    callbacks.current.announce('Working out your quote');
    void run();
    return () => {
      mounted.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Focus the heading when the failure appears, so it is read out.
  // The tab title names the failure too (P5). A new step sets its own.
  useEffect(() => {
    if (status !== 'failed') return;
    headingRef.current?.focus();
    document.title = documentTitle('generating', PROBLEM_TITLES.quoteFailed);
  }, [status]);

  function tryAgain() {
    if (status === 'retrying') return;
    setStatus('retrying');
    callbacks.current.announce('Trying again');
    void run();
  }

  const progress = <Progress {...progressFor('generating')!} />;

  if (status === 'loading') {
    return (
      <LoadingChecklist
        progress={progress}
        banner={banner}
        title="Working out your quote"
        intro="This usually takes a few seconds. Please keep this page open. Your answers are saved."
        items={['Answers received', 'Pricing your cover', 'Preparing your quote']}
      />
    );
  }

  return (
    <div>
      {progress}
      <BannerSlot>{banner}</BannerSlot>
      <h1 ref={headingRef} tabIndex={-1} className="mt-xl text-h1 text-primary">
        We could not work out your quote
      </h1>
      <p className="mt-lg text-body-lg text-secondary">
        Something went wrong on our side. Your answers are saved, so you do not need to enter anything again.
      </p>
      <Alert variant="error" title="Your quote was not created" className="mt-xl">
        Nothing has been charged. Please try again.
      </Alert>
      <div className="mt-xl flex flex-col gap-md sm:flex-row">
        <Button loading={status === 'retrying'} onClick={tryAgain}>
          {status === 'retrying' ? 'Trying again' : 'Try again'}
        </Button>
        <Button variant="secondary" onClick={onCheckAnswers}>
          Check my answers
        </Button>
      </div>
      <p className="mt-xl text-small text-muted">Pressing Try again more than once will not create extra quotes.</p>
    </div>
  );
}
