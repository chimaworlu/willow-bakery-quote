import type { ReactNode } from 'react';
import { Alert } from '../components/Alert.tsx';
import { BannerSlot } from '../components/BannerSlot.tsx';
import { Button } from '../components/Button.tsx';
import { DetailsCard } from '../components/DetailsCard.tsx';
import { Progress } from '../components/Progress.tsx';
import { formatDateLong } from '../data/dates.ts';
import { formatGBP } from '../data/facts.ts';
import { coverRows, priceChange, type Row } from '../data/quoteText.ts';
import { progressFor } from '../data/steps.ts';
import { useAnswers } from '../state/answers.ts';

type UpdatedScreenProps = {
  onReviewAndAccept: () => void;
  onEditAnswers: () => void;
  onCheckAnswers: () => void;
  banner?: ReactNode;
};

/** Screen 10 (designs 10 and M10): the new price beside the one before the edit, and why it changed. */
export function UpdatedScreen({ onReviewAndAccept, onEditAnswers, onCheckAnswers, banner }: UpdatedScreenProps) {
  const { quote, previousQuote } = useAnswers();
  const progress = <Progress {...progressFor('updated')!} />;

  if (!quote || !previousQuote) {
    // Only reachable by browser history after the answers changed again.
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

  const change = priceChange(previousQuote, quote);
  const changed: Row[] = [
    quote.employees !== previousQuote.employees && {
      label: 'Employees',
      value: `${quote.employees} (was ${previousQuote.employees})`,
    },
    quote.cover.start !== previousQuote.cover.start && {
      label: 'Cover starts',
      value: `${formatDateLong(quote.cover.start)} (was ${formatDateLong(previousQuote.cover.start)})`,
    },
    {
      label: 'Monthly price',
      value:
        change.direction === 'same'
          ? `${formatGBP(quote.monthlyPrice)} (no change)`
          : `${formatGBP(quote.monthlyPrice)} (was ${formatGBP(previousQuote.monthlyPrice)})`,
    },
    { label: 'Cover', value: change.coverSame ? 'No change' : 'Changed' },
  ].filter((row): row is Row => Boolean(row));

  return (
    <div>
      {progress}
      <BannerSlot>{banner}</BannerSlot>
      <h1 tabIndex={-1} className="mt-xl text-h1 text-primary">
        Your price has been updated
      </h1>
      <p className="mt-sm text-body-lg text-secondary">Here is your new price, next to the one you saw before.</p>

      <section aria-label="New and previous price" className="@container mt-xl rounded-lg border border-brand bg-brand-subtle p-xl">
        {/* Side by side (designs 10, M10); stacked only when large text leaves too little room. */}
        <dl className="grid @[14rem]:grid-cols-2">
          <div className="min-w-0 pb-lg @[14rem]:pr-lg @[14rem]:pb-0">
            <dt className="text-caption text-secondary uppercase">New price</dt>
            <dd className="mt-xs flex flex-wrap items-baseline gap-x-sm">
              <span className="text-price text-primary">{formatGBP(quote.monthlyPrice)}</span>
              <span className="text-body-lg text-secondary">a month</span>
            </dd>
          </div>
          <div className="min-w-0 border-t border-default pt-lg @[14rem]:border-t-0 @[14rem]:border-l @[14rem]:pt-0 @[14rem]:pl-lg">
            <dt className="text-caption text-secondary uppercase">Previous price</dt>
            <dd className="mt-xs flex flex-wrap items-baseline gap-x-sm">
              <span className="text-price text-muted">{formatGBP(previousQuote.monthlyPrice)}</span>
              <span className="text-body-lg text-secondary">a month</span>
            </dd>
          </div>
        </dl>
      </section>

      <Alert title={change.title} className="mt-xl">
        {change.explanation}
      </Alert>

      <DetailsCard title="What changed" rows={changed} className="mt-xl" />
      <DetailsCard
        title={change.coverSame ? 'Your cover, unchanged' : 'Your cover'}
        rows={coverRows(quote.cover)}
        className="mt-xl"
      />

      <div className="mt-xl flex flex-col gap-md sm:flex-row">
        <Button onClick={onReviewAndAccept}>Review and accept</Button>
        <Button variant="secondary" onClick={onEditAnswers}>
          Edit answers
        </Button>
      </div>
    </div>
  );
}
