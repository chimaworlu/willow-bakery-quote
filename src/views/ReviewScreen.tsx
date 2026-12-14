import { useRef, type ReactNode } from 'react';
import { BannerSlot } from '../components/BannerSlot.tsx';
import { Button } from '../components/Button.tsx';
import { Checkbox } from '../components/Checkbox.tsx';
import { DetailsCard } from '../components/DetailsCard.tsx';
import { Progress } from '../components/Progress.tsx';
import { coverEndDate, formatDateLong } from '../data/dates.ts';
import { formatGBP } from '../data/facts.ts';
import { coverRows, paymentSchedule } from '../data/quoteText.ts';
import { progressFor } from '../data/steps.ts';
import { useAnswers } from '../state/answers.ts';

type ReviewScreenProps = {
  onContinue: () => void;
  onEditAnswers: () => void;
  onCheckAnswers: () => void;
  banner?: ReactNode;
};

const ACCEPT_ID = 'accept-quote';
const CONTINUE_HINT_ID = 'continue-hint';

/**
 * Screen 11 (designs 11, 11b, M11): cover, dates and payments from the
 * current quote, and an explicit "accept" box. Continue is not available
 * until the box is ticked for this very quote.
 */
export function ReviewScreen({ onContinue, onEditAnswers, onCheckAnswers, banner }: ReviewScreenProps) {
  const { answers, quote, accepted, setAccepted } = useAnswers();
  const checkboxRef = useRef<HTMLInputElement>(null);
  const progress = <Progress {...progressFor('review')!} />;

  if (!quote) {
    // Only reachable by browser history after the answers changed: there is no price to accept.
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

  const schedule = paymentSchedule(quote.monthlyPrice);
  const monthly = formatGBP(schedule.monthly);
  const datesAndPayments = [
    {
      label: 'Cover dates',
      value: `${formatDateLong(quote.cover.start)} to ${formatDateLong(coverEndDate(quote.cover.start))}`,
    },
    { label: 'Employees', value: String(answers.employees ?? quote.employees) },
    { label: 'Payments', value: `${schedule.instalments} monthly payments of ${monthly}` },
    { label: 'Total', value: formatGBP(schedule.total) },
    { label: 'Due today', value: `${formatGBP(schedule.dueToday)} (first payment)` },
    { label: 'Extra fees', value: schedule.extraFees === 0 ? 'None' : formatGBP(schedule.extraFees) },
  ];

  return (
    <div>
      {progress}
      <BannerSlot>{banner}</BannerSlot>
      <h1 tabIndex={-1} className="mt-xl text-h1 text-primary">
        Review and accept your quote
      </h1>
      <p className="mt-sm text-body-lg text-secondary">
        Check your cover, dates and payments. You only pay once you accept.
      </p>

      <DetailsCard title="Your cover" rows={coverRows(quote.cover)} className="mt-xl" />
      <DetailsCard title="Dates and payments" rows={datesAndPayments} className="mt-xl" />

      <div className="mt-xl">
        <Checkbox
          ref={checkboxRef}
          id={ACCEPT_ID}
          checked={accepted}
          onChange={(event) => setAccepted(event.target.checked)}
          label={`I have read the cover above and accept this quote of ${monthly} a month.`}
        />
      </div>
      <p className="mt-lg text-small text-muted">If you change your answers, you will need to accept the new quote again.</p>
      {!accepted && (
        <p id={CONTINUE_HINT_ID} className="mt-xs text-small text-muted">
          Tick the box above to continue to payment.
        </p>
      )}

      <div className="mt-xl flex flex-col gap-md sm:flex-row">
        <Button variant="secondary" onClick={onEditAnswers}>
          Edit answers
        </Button>
        {/* aria-disabled, not disabled: it stays reachable so the hint above is read with it. */}
        <Button
          aria-disabled={!accepted || undefined}
          aria-describedby={accepted ? undefined : CONTINUE_HINT_ID}
          onClick={() => {
            if (accepted) onContinue();
            else checkboxRef.current?.focus();
          }}
        >
          Continue to payment
        </Button>
      </div>
    </div>
  );
}
