import type { ReactNode } from 'react';
import { Alert } from '../components/Alert.tsx';
import { BannerSlot } from '../components/BannerSlot.tsx';
import { Button } from '../components/Button.tsx';
import { DetailsCard } from '../components/DetailsCard.tsx';
import { Progress } from '../components/Progress.tsx';
import { coverEndDate, formatDateLong } from '../data/dates.ts';
import { formatGBP } from '../data/facts.ts';
import { coverRows, paymentSchedule } from '../data/quoteText.ts';
import { progressFor } from '../data/steps.ts';
import { useAnswers } from '../state/answers.ts';

type ConfirmationScreenProps = {
  onStartAgain: () => void;
  banner?: ReactNode;
};

/** Screen 14 (designs 14 and M14): the demo policy, built from the purchase, quote, answers and facts. */
export function ConfirmationScreen({ onStartAgain, banner }: ConfirmationScreenProps) {
  const { answers, quote, purchase } = useAnswers();
  if (!purchase || !quote) return null; // guardStep sends this to review first

  const schedule = paymentSchedule(quote.monthlyPrice);
  const start = formatDateLong(quote.cover.start);
  const firstName = answers.contactName.trim().split(/\s+/)[0];
  const policy = [
    { label: 'Policy reference', value: purchase.policyRef },
    { label: 'Status', value: 'Active (demo policy)' },
    { label: 'Business', value: answers.businessName.trim() },
    { label: 'Cover dates', value: `${start} to ${formatDateLong(coverEndDate(quote.cover.start))}` },
    { label: 'Employees', value: String(answers.employees ?? quote.employees) },
    {
      label: 'Agreed price',
      value: `${formatGBP(schedule.monthly)} a month (${formatGBP(schedule.total)} over ${schedule.instalments} months)`,
    },
  ];
  const receipt = [
    { label: 'Paid today', value: formatGBP(purchase.amount) },
    { label: 'Payment date', value: formatDateLong(purchase.paidAt) },
    { label: 'Receipt number', value: purchase.receiptNumber },
    { label: 'Payment method', value: `Test card ending ${purchase.last4}` },
    { label: 'Remaining', value: `${schedule.remaining} monthly payments of ${formatGBP(schedule.monthly)}` },
  ];

  return (
    <div>
      <Progress {...progressFor('confirmation')!} />
      <BannerSlot>{banner}</BannerSlot>
      <Alert variant="success" title="Payment received" className="mt-xl">
        Your demo policy is active from {start}.
      </Alert>
      <h1 tabIndex={-1} className="mt-xl text-h1 text-primary">
        You are covered
      </h1>
      <p className="mt-sm text-body-lg text-secondary">
        {firstName ? `Thank you, ${firstName}.` : 'Thank you.'} Here is a summary of your purchase.
      </p>

      <DetailsCard title="Your policy" rows={policy} className="mt-xl" />
      <DetailsCard title="Your cover" rows={coverRows(quote.cover)} className="mt-xl" />
      <DetailsCard title="Payment receipt" rows={receipt} className="mt-xl" />

      <div className="mt-xl">
        <Button variant="secondary" onClick={onStartAgain}>
          Start again
        </Button>
      </div>
    </div>
  );
}
