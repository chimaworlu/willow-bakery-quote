import type { FormEvent } from 'react';
import { BannerSlot } from '../components/BannerSlot.tsx';
import { Button } from '../components/Button.tsx';
import { FormActions } from '../components/FormActions.tsx';
import { Progress } from '../components/Progress.tsx';
import { formatDateLong } from '../data/dates.ts';
import { facts, formatGBP } from '../data/facts.ts';
import { activityLabel, coverSummary } from '../data/options.ts';
import { progressFor, type EditSection, type StepId } from '../data/steps.ts';
import { useAnswers, type Answers } from '../state/answers.ts';
import { nextUnfinishedStep } from '../state/resume.ts';
import type { ScreenProps } from './screen.ts';

type Row = { label: string; value: string };

type Section = {
  id: EditSection;
  title: string;
  /** Visible link text, as in design 5. */
  edit: string;
  /** Read after the visible text, so every Edit link has a unique, clear name. */
  editHidden: string;
  rows: Row[];
};

function sections(answers: Answers): Section[] {
  const { cover } = facts;
  const has = (id: Answers['covers'][number]) => answers.covers.includes(id);
  const coverRows: Row[] = [{ label: 'Cover', value: coverSummary(answers.covers) }];
  if (has('public-liability')) coverRows.push({ label: 'Liability limit', value: `Up to ${formatGBP(cover.publicLiabilityLimit)}` });
  if (has('business-equipment')) {
    coverRows.push(
      { label: 'Equipment cover', value: formatGBP(cover.equipmentCover) },
      { label: 'Equipment excess', value: `${formatGBP(cover.equipmentExcess)} per equipment claim` },
      { label: 'Not covered', value: cover.exclusions.join(', ') },
    );
  }

  return [
    {
      id: 'business',
      title: 'About your business',
      edit: 'Edit business',
      editHidden: ' activity and details',
      rows: [
        { label: 'Activity', value: answers.activity ? activityLabel(answers.activity) : '' },
        { label: 'Business name', value: answers.businessName },
        { label: 'Address', value: answers.businessAddress },
        { label: 'Contact', value: answers.contactName },
        { label: 'Email', value: answers.contactEmail },
        { label: 'Trading since', value: answers.tradingSince },
      ],
    },
    { id: 'cover', title: 'Your cover', edit: 'Edit cover', editHidden: ' choices', rows: coverRows },
    {
      id: 'questions',
      title: 'A few questions',
      edit: 'Edit questions',
      editHidden: ' about turnover, employees, claims and start date',
      rows: [
        { label: 'Annual turnover', value: answers.annualTurnover !== null ? formatGBP(answers.annualTurnover) : '' },
        { label: 'Employees', value: answers.employees !== null ? String(answers.employees) : '' },
        { label: 'Previous claims', value: answers.previousClaims === 'no' ? 'None' : answers.previousClaims === 'yes' ? 'Yes' : '' },
        { label: 'Cover start date', value: answers.coverStart ? formatDateLong(answers.coverStart) : '' },
      ],
    },
  ];
}

type CheckAnswersScreenProps = ScreenProps & {
  /** Opens a section's first step; Continue there comes back here. */
  onEdit: (section: EditSection) => void;
};

/** The Check answers section an unfinished step (1 to 4) belongs to. */
function sectionFor(step: StepId): EditSection {
  if (step === 'cover') return 'cover';
  if (step === 'questionnaire') return 'questions';
  return 'business';
}

/** Screen 5 (design 5). */
export function CheckAnswersScreen({ onBack, onNext, onEdit, banner, onStartAgain }: CheckAnswersScreenProps) {
  const { answers } = useAnswers();

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    // Answers change as they are typed, so browser Forward can bring an
    // unfinished or unpriceable answer (3 employees) here. Send it back to
    // its section instead of asking for a quote that cannot exist.
    const unfinished = nextUnfinishedStep(answers);
    if (unfinished !== 'check') {
      onEdit(sectionFor(unfinished));
      return;
    }
    onNext();
  }

  return (
    <form noValidate onSubmit={onSubmit}>
      <Progress {...progressFor('check')!} />
      <BannerSlot>{banner}</BannerSlot>
      <h1 tabIndex={-1} className="mt-xl text-h1 text-primary">
        Check your answers
      </h1>
      <p className="mt-sm text-body-lg text-secondary">Make sure everything is right. You can change any answer.</p>

      <div className="mt-xl flex flex-col gap-xl">
        {sections(answers).map((section) => (
          <section
            key={section.id}
            aria-labelledby={`check-${section.id}`}
            className="rounded-lg border border-default bg-page p-xl"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-x-lg gap-y-xs">
              <h2 id={`check-${section.id}`} className="text-h3 text-primary">
                {section.title}
              </h2>
              <Button variant="tertiary" onClick={() => onEdit(section.id)}>
                {section.edit}
                <span className="sr-only">{section.editHidden}</span>
              </Button>
            </div>
            <dl className="mt-sm">
              {section.rows.map((row) => (
                <div
                  key={row.label}
                  className="border-b border-subtle py-lg sm:grid sm:grid-cols-[minmax(0,11rem)_minmax(0,1fr)] sm:items-baseline sm:gap-lg"
                >
                  <dt className="text-small text-muted">{row.label}</dt>
                  <dd className="mt-xs text-body text-primary wrap-anywhere sm:mt-0">{row.value || 'Not answered'}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>

      <FormActions onBack={onBack} continueLabel="Get my quote" onStartAgain={onStartAgain} />
    </form>
  );
}
