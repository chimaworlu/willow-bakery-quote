import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Alert } from '../components/Alert.tsx';
import { BannerSlot } from '../components/BannerSlot.tsx';
import { Button } from '../components/Button.tsx';
import { SpinnerIcon, SuccessIcon } from '../components/icons.tsx';
import { Progress } from '../components/Progress.tsx';
import { formatGBP } from '../data/facts.ts';
import { progressFor } from '../data/steps.ts';
import { requestQuote, type Quote } from '../services/pricing.ts';
import { useAnswers } from '../state/answers.ts';

type GeneratingScreenProps = {
  onQuoteReady: (quote: Quote) => void;
  onCheckAnswers: () => void;
  /** Says something through the page's polite live region. */
  announce: (message: string) => void;
  banner?: ReactNode;
};

const CHECKLIST = ['Answers received', 'Pricing your cover', 'Preparing your quote'] as const;
/** When each checklist item starts, in ms from the start of the request. */
const STARTS = [0, 700, 1700];

type Status = 'loading' | 'retrying' | 'failed';

/** Screen 6 (designs 6 and P5): works out the quote, or explains that it could not. */
export function GeneratingScreen({ onQuoteReady, onCheckAnswers, announce, banner }: GeneratingScreenProps) {
  const { answers, quoteFailed } = useAnswers();
  const [status, setStatus] = useState<Status>('loading');
  const [elapsed, setElapsed] = useState(0);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const mounted = useRef(true);
  // Latest callbacks, so the request below runs once without re-subscribing.
  const callbacks = useRef({ onQuoteReady, announce, quoteFailed });
  useEffect(() => {
    callbacks.current = { onQuoteReady, announce, quoteFailed };
  }, [onQuoteReady, announce, quoteFailed]);

  function run() {
    return requestQuote(answers).then(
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
    const started = Date.now();
    const timer = window.setInterval(() => setElapsed(Date.now() - started), 200);
    void run();
    return () => {
      mounted.current = false;
      window.clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Focus the heading when the failure appears, so it is read out.
  useEffect(() => {
    if (status === 'failed') headingRef.current?.focus();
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
      <div>
        {progress}
        <BannerSlot>{banner}</BannerSlot>
        <SpinnerIcon className="mt-xl size-12 text-primary" />
        <h1 tabIndex={-1} className="mt-xl text-h1 text-primary">
          Working out your quote
        </h1>
        <p className="mt-lg text-body-lg text-secondary">
          This usually takes a few seconds. Please keep this page open. Your answers are saved.
        </p>
        <ul className="mt-xl flex flex-col gap-md">
          {CHECKLIST.map((item, index) => {
            const next = STARTS[index + 1] ?? Infinity;
            const state = elapsed >= next ? 'done' : elapsed >= STARTS[index] ? 'in progress' : 'waiting';
            return (
              <li key={item} className="flex items-center gap-md">
                {state === 'done' ? (
                  <SuccessIcon className="size-6 shrink-0 text-success" />
                ) : state === 'in progress' ? (
                  <SpinnerIcon className="size-6 shrink-0 text-primary" />
                ) : (
                  <span aria-hidden="true" className="size-6 shrink-0 rounded-full border-2 border-input" />
                )}
                <span className={state === 'waiting' ? 'text-body text-muted' : 'text-body-strong text-primary'}>
                  {item}, {state}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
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
