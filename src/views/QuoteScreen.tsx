import type { ReactNode } from 'react';
import { BannerSlot } from '../components/BannerSlot.tsx';
import { Button } from '../components/Button.tsx';
import { Progress } from '../components/Progress.tsx';
import { formatDateLong } from '../data/dates.ts';
import { formatGBP } from '../data/facts.ts';
import { progressFor } from '../data/steps.ts';
import { useAnswers } from '../state/answers.ts';

type QuoteScreenProps = {
  onReviewAndBuy: () => void;
  onCheckAnswers: () => void;
  banner?: ReactNode;
};

/** Screen 7 (designs 7 and M7): the monthly price and the cover in plain words. */
export function QuoteScreen({ onReviewAndBuy, onCheckAnswers, banner }: QuoteScreenProps) {
  const { answers, quote } = useAnswers();
  const progress = <Progress {...progressFor('quote')!} />;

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

  const { cover } = quote;
  const rows = [
    cover.publicLiabilityLimit !== null && {
      label: 'Public liability',
      value: `Up to ${formatGBP(cover.publicLiabilityLimit)}`,
    },
    cover.equipmentCover !== null && { label: 'Business equipment', value: `${formatGBP(cover.equipmentCover)} of cover` },
    cover.equipmentExcess !== null && {
      label: 'Equipment excess',
      value: `${formatGBP(cover.equipmentExcess)} per equipment claim`,
    },
    cover.exclusions.length > 0 && { label: 'Not covered', value: cover.exclusions.join(', ') },
  ].filter((row): row is { label: string; value: string } => Boolean(row));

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
        <p className="mt-sm text-small text-secondary">Cover starts {formatDateLong(cover.start)}</p>
      </section>

      <section aria-labelledby="covered-title" className="mt-xl rounded-lg border border-default p-xl">
        <h2 id="covered-title" className="text-h3 text-primary">
          What is covered
        </h2>
        <dl className="mt-sm">
          {rows.map((row) => (
            <div
              key={row.label}
              className="border-b border-default py-lg sm:grid sm:grid-cols-[minmax(0,11rem)_minmax(0,1fr)] sm:items-baseline sm:gap-lg"
            >
              <dt className="text-small text-muted">{row.label}</dt>
              <dd className="mt-xs text-body text-primary wrap-anywhere sm:mt-0">{row.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="mt-xl">
        <Button onClick={onReviewAndBuy}>Review and buy</Button>
      </div>
    </div>
  );
}
