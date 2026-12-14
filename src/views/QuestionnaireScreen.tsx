import { useState, type FormEvent } from 'react';
import { flushSync } from 'react-dom';
import { BannerSlot } from '../components/BannerSlot.tsx';
import { ChoiceCard } from '../components/ChoiceCard.tsx';
import { FieldError } from '../components/FieldError.tsx';
import { FormActions } from '../components/FormActions.tsx';
import { Progress } from '../components/Progress.tsx';
import { TextField } from '../components/TextField.tsx';
import { formatDateLong, parseDateInput } from '../data/dates.ts';
import { formatGBP } from '../data/facts.ts';
import { CLAIMS_OPTIONS } from '../data/options.ts';
import { progressFor } from '../data/steps.ts';
import { parseWholeNumber, parseWholePounds, validateQuestions } from '../data/validation.ts';
import { useAnswers } from '../state/answers.ts';
import type { ScreenProps } from './screen.ts';

/** Fields that can have errors, in page order (the first invalid one gets focus). */
const FIELD_IDS = {
  annualTurnover: 'annual-turnover',
  employees: 'employees',
  previousClaims: 'previous-claims-no',
  coverStart: 'cover-start',
} as const;
const CLAIMS_ERROR_ID = 'previous-claims-error';

/** Screen 4 (designs 4 and M4). */
export function QuestionnaireScreen({ onBack, onNext, banner, onStartAgain }: ScreenProps) {
  const { answers, update } = useAnswers();
  const [showErrors, setShowErrors] = useState(false);
  const errors = showErrors ? validateQuestions(answers) : {};

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const found = validateQuestions(answers);
    const firstInvalid = (Object.keys(FIELD_IDS) as (keyof typeof FIELD_IDS)[]).find((key) => found[key]);
    if (firstInvalid) {
      // Show every error at once, keep what was typed, focus the first problem.
      flushSync(() => setShowErrors(true));
      document.getElementById(FIELD_IDS[firstInvalid])?.focus();
      return;
    }
    onNext();
  }

  return (
    <form noValidate onSubmit={onSubmit}>
      <Progress {...progressFor('questionnaire')!} />
      <BannerSlot>{banner}</BannerSlot>
      <h1 tabIndex={-1} className="mt-xl text-h1 text-primary">
        A few more questions
      </h1>
      <p className="mt-sm text-body-lg text-secondary">These help us work out your price.</p>

      <div className="mt-xl flex flex-col gap-xl">
        <TextField
          id={FIELD_IDS.annualTurnover}
          label="Annual turnover"
          hint="Roughly how much the business takes in over a year."
          inputMode="numeric"
          autoComplete="off"
          placeholder="e.g. £180,000"
          value={answers.annualTurnoverText}
          onChange={(event) =>
            update({ annualTurnoverText: event.target.value, annualTurnover: parseWholePounds(event.target.value) })
          }
          onBlur={() => {
            // Tidy a valid amount to "£180,000"; leave anything else exactly as typed.
            if (answers.annualTurnover !== null && answers.annualTurnover > 0) {
              update({ annualTurnoverText: formatGBP(answers.annualTurnover) });
            }
          }}
          error={errors.annualTurnover}
        />
        <TextField
          id={FIELD_IDS.employees}
          label="Number of employees"
          hint="Count everyone who works for you, including part-time staff."
          inputMode="numeric"
          autoComplete="off"
          placeholder="e.g. 4"
          value={answers.employeesText}
          onChange={(event) =>
            update({ employeesText: event.target.value, employees: parseWholeNumber(event.target.value) })
          }
          error={errors.employees}
        />

        <fieldset className="min-w-0" aria-describedby={errors.previousClaims ? CLAIMS_ERROR_ID : undefined}>
          <legend className="text-small-strong text-primary">Have you made any business insurance claims before?</legend>
          {errors.previousClaims && (
            <div className="mt-sm">
              <FieldError id={CLAIMS_ERROR_ID} message={errors.previousClaims} />
            </div>
          )}
          <div className="mt-md flex flex-col gap-md">
            {CLAIMS_OPTIONS.map((option) => (
              <ChoiceCard
                key={option.id}
                type="radio"
                id={`previous-claims-${option.id}`}
                name="previous-claims"
                value={option.id}
                checked={answers.previousClaims === option.id}
                onChange={() => update({ previousClaims: option.id })}
                label={option.label}
                description={option.description}
                describedBy={errors.previousClaims ? CLAIMS_ERROR_ID : undefined}
                invalid={Boolean(errors.previousClaims)}
              />
            ))}
          </div>
        </fieldset>

        <TextField
          id={FIELD_IDS.coverStart}
          label="Cover start date"
          hint="Cover can start today or on a later date."
          autoComplete="off"
          placeholder="e.g. 7 December 2026"
          value={answers.coverStartText}
          onChange={(event) =>
            update({ coverStartText: event.target.value, coverStart: parseDateInput(event.target.value) })
          }
          onBlur={() => {
            // Tidy a readable date to "7 December 2026"; leave anything else as typed.
            if (answers.coverStart) update({ coverStartText: formatDateLong(answers.coverStart) });
          }}
          error={errors.coverStart}
        />
      </div>

      <FormActions onBack={onBack} onStartAgain={onStartAgain} />
    </form>
  );
}
