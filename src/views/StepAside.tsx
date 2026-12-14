import { Alert } from '../components/Alert.tsx';
import { SummaryCard } from '../components/SummaryCard.tsx';
import { Button } from '../components/Button.tsx';
import { formatDateLong } from '../data/dates.ts';
import { formatGBP } from '../data/facts.ts';
import { CLAIMS_SHORT, activityLabel, coverSummary } from '../data/options.ts';
import { stepIndex, type StepId } from '../data/steps.ts';
import { useAnswers } from '../state/answers.ts';

const WHAT_TO_EXPECT = [
  'About your business',
  'Business details',
  'Choose your cover',
  'A few questions',
  'Check and get your price',
];

type StepAsideProps = {
  step: StepId;
  /** Opens the edit panel (Your quote). */
  onEditAnswers: () => void;
};

/** The side panel for each step. */
export function StepAside({ step, onEditAnswers }: StepAsideProps) {
  const { answers, quote, previousQuote } = useAnswers();

  if (step === 'quote' || step === 'updated') {
    // P6: the new count is saved but not yet priced.
    const unpriced =
      !quote && previousQuote !== null && answers.employees !== null && answers.employees !== previousQuote.employees;
    const rows = [
      { label: 'Business', value: answers.businessName.trim() },
      {
        label: 'Employees',
        value: answers.employees === null ? '' : `${answers.employees}${unpriced ? ' (saved)' : ''}`,
      },
      { label: 'Turnover', value: answers.annualTurnover === null ? '' : formatGBP(answers.annualTurnover) },
      { label: 'Previous claims', value: answers.previousClaims ? CLAIMS_SHORT[answers.previousClaims] : '' },
      { label: 'Cover starts', value: answers.coverStart ? formatDateLong(answers.coverStart) : '' },
    ];
    return (
      <SummaryCard
        title="Based on your answers"
        rows={rows}
        action={
          <Button variant="tertiary" onClick={onEditAnswers}>
            Edit answers
          </Button>
        }
      />
    );
  }

  if (step === 'activity') {
    return (
      <SummaryCard title="What to expect">
        <ol className="mt-lg flex flex-col gap-sm text-body-lg text-secondary">
          {WHAT_TO_EXPECT.map((item, index) => (
            <li key={item} className="flex gap-sm">
              <span>{index + 1}.</span>
              <span>{item}</span>
            </li>
          ))}
        </ol>
        <Alert title="No account needed" className="mt-lg">
          We save your answers in this browser, so you can leave and come back later.
        </Alert>
      </SummaryCard>
    );
  }

  if (step === 'check') {
    return (
      <SummaryCard title="What happens next">
        <p className="mt-md text-body text-secondary">
          We'll work out your monthly price. You'll see your cover again before you buy, and you can still make
          changes.
        </p>
        <Alert title="You won't be charged yet" className="mt-lg">
          Nothing is bought until you accept your quote and pay.
        </Alert>
      </SummaryCard>
    );
  }

  if (stepIndex(step) < stepIndex('generating')) {
    // A row appears once its screen is done; cover shows live while choosing.
    const at = stepIndex(step);
    const rows = [
      at > stepIndex('details') && answers.businessName.trim() && { label: 'Business', value: answers.businessName.trim() },
      at > stepIndex('activity') && answers.activity && { label: 'Activity', value: activityLabel(answers.activity) },
      at >= stepIndex('cover') && answers.covers.length > 0 && { label: 'Cover', value: coverSummary(answers.covers) },
      { label: 'Price', value: 'Shown when you finish' },
    ].filter((row): row is { label: string; value: string } => Boolean(row));
    return <SummaryCard title="Your quote so far" rows={rows} />;
  }

  return (
    <SummaryCard title="Your quote">
      <p className="mt-md text-body text-secondary">Side panel content comes with each screen.</p>
    </SummaryCard>
  );
}
