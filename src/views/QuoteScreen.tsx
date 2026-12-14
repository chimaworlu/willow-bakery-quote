import { useState, type ReactNode } from 'react';
import { Alert } from '../components/Alert.tsx';
import { BannerSlot } from '../components/BannerSlot.tsx';
import { Button } from '../components/Button.tsx';
import { DetailsCard } from '../components/DetailsCard.tsx';
import { Progress } from '../components/Progress.tsx';
import { formatDateLong } from '../data/dates.ts';
import { formatGBP } from '../data/facts.ts';
import { coverRows, outOfDateText } from '../data/quoteText.ts';
import { progressFor } from '../data/steps.ts';
import { useAnswers } from '../state/answers.ts';

type QuoteScreenProps = {
  onReviewAndBuy: () => void;
  onCheckAnswers: () => void;
  /** P6: work out the price for the changed answers (step 9). */
  onTryAgain: () => void;
  banner?: ReactNode;
};

/**
 * Screen 7 (designs 7 and M7): the monthly price and the cover in plain words.
 * When the answers changed and the new price could not be worked out, the
 * "price out of date" form (P6): the old price greyed, nothing can be bought.
 */
export function QuoteScreen({ onReviewAndBuy, onCheckAnswers, onTryAgain, banner }: QuoteScreenProps) {
  const { answers, quote, previousQuote } = useAnswers();
  const [retrying, setRetrying] = useState(false);
  const progress = <Progress {...progressFor('quote')!} />;

  if (!quote && previousQuote) {
    const employeesNow = answers.employees;
    return (
      <div>
        {progress}
        <BannerSlot>{banner}</BannerSlot>
        <h1 tabIndex={-1} className="mt-xl text-h1 text-primary">
          Your price needs updating
        </h1>
        <p className="mt-sm text-body-lg text-secondary">Your answers have changed, so the price below is out of date.</p>

        <Alert variant="error" title="We could not update your price" className="mt-xl" focusTitle>
          {employeesNow !== null && employeesNow !== previousQuote.employees
            ? `Your new answer of ${employeesNow} employees is saved.`
            : 'Your new answers are saved.'}{' '}
          You cannot continue until the price is updated.
        </Alert>

        <section aria-labelledby="price-title" className="mt-xl rounded-lg border border-brand bg-brand-subtle p-xl">
          <p className="inline-flex rounded-full bg-warning-subtle px-sm py-xs text-caption text-warning">Out of date</p>
          <h2 id="price-title" className="mt-sm text-caption text-secondary uppercase">
            Monthly price
          </h2>
          <p className="mt-xs flex flex-wrap items-baseline gap-x-sm">
            <span className="text-price text-muted">
              <span className="sr-only">Out of date price: </span>
              {formatGBP(previousQuote.monthlyPrice)}
            </span>
            <span className="text-body-lg text-secondary">a month</span>
          </p>
          <p className="mt-sm text-small text-secondary">{outOfDateText(previousQuote, employeesNow)}</p>
        </section>

        <DetailsCard title="What is covered" rows={coverRows(previousQuote.cover)} className="mt-xl" />

        <div className="mt-xl flex flex-col gap-md sm:flex-row">
          <Button
            loading={retrying}
            onClick={() => {
              // One request however often it is pressed: the first press moves on to step 9.
              if (retrying) return;
              setRetrying(true);
              onTryAgain();
            }}
          >
            {retrying ? 'Trying again' : 'Try again'}
          </Button>
          {/* Disabled so nothing can be bought on the old price. */}
          <Button variant="secondary" disabled>
            Review and buy
          </Button>
        </div>
      </div>
    );
  }

  if (!quote) {
    // Only reachable by browser history after the answers changed: there is no price to show.
    return (
      <div>
        {progress}
        <BannerSlot>{banner}</BannerSlot>
        <h1 tabIndex={-1} className="mt-xl text-h1 text-primary">
          Your quote needs working out again
        </h1>
        <p className="mt-sm text-body-lg text-secondary">Your answers have changed since we worked out your price.</p>
        <div className="mt-xl">
          <Button onClick={onCheckAnswers}>Check my answers</Button>
        </div>
      </div>
    );
  }

  return (
    <div>
      {progress}
      <BannerSlot>{banner}</BannerSlot>
      <h1 tabIndex={-1} className="mt-xl text-h1 text-primary">
        Your quote is ready
      </h1>
      <p className="mt-sm text-body-lg text-secondary">
        Here is the price for {answers.businessName.trim()}. Check the cover and your answers before you buy.
      </p>

      <section aria-labelledby="price-title" className="mt-xl rounded-lg border border-brand bg-brand-subtle p-xl">
        <h2 id="price-title" className="text-caption text-secondary uppercase">
          Monthly price
        </h2>
        <p className="mt-xs flex flex-wrap items-baseline gap-x-sm">
          <span className="text-price text-primary">{formatGBP(quote.monthlyPrice)}</span>
          <span className="text-body-lg text-secondary">a month</span>
        </p>
        <p className="mt-sm text-small text-secondary">Cover starts {formatDateLong(quote.cover.start)}</p>
      </section>

      <DetailsCard title="What is covered" rows={coverRows(quote.cover)} className="mt-xl" />

      <div className="mt-xl">
        <Button onClick={onReviewAndBuy}>Review and buy</Button>
      </div>
    </div>
  );
}
