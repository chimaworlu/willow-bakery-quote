import { useRef, useState, type FormEvent } from 'react';
import { flushSync } from 'react-dom';
import { Alert } from '../components/Alert.tsx';
import { CoverCard } from '../components/CoverCard.tsx';
import { FieldError } from '../components/FieldError.tsx';
import { BannerSlot } from '../components/BannerSlot.tsx';
import { FormActions } from '../components/FormActions.tsx';
import { Progress } from '../components/Progress.tsx';
import { TextField } from '../components/TextField.tsx';
import { facts, formatGBP } from '../data/facts.ts';
import { COVER_OPTIONS, type CoverId } from '../data/options.ts';
import { progressFor } from '../data/steps.ts';
import { validateCovers } from '../data/validation.ts';
import { useAnswers } from '../state/answers.ts';
import type { ScreenProps } from './screen.ts';

const ERROR_ID = 'covers-error';
const HINT_ID = 'covers-hint';

/** Screen 3 (designs 3 and M3). Both covers can be chosen; at least one is needed. */
export function CoverScreen({ onBack, onNext, banner, onStartAgain }: ScreenProps) {
  const { answers, update } = useAnswers();
  const [showErrors, setShowErrors] = useState(false);
  const errorRef = useRef<HTMLParagraphElement>(null);
  const error = showErrors ? validateCovers(answers) : null;
  const hasEquipment = answers.covers.includes('business-equipment');

  function toggle(id: CoverId, on: boolean) {
    // Keep the order the cards are shown in.
    const next = COVER_OPTIONS.map((option) => option.id).filter((cover) =>
      cover === id ? on : answers.covers.includes(cover),
    );
    update({ covers: next });
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (validateCovers(answers)) {
      flushSync(() => setShowErrors(true));
      errorRef.current?.focus();
      return;
    }
    onNext();
  }

  return (
    <form noValidate onSubmit={onSubmit}>
      <Progress {...progressFor('cover')!} />
      <BannerSlot>{banner}</BannerSlot>
      <fieldset className="mt-xl min-w-0" aria-describedby={[HINT_ID, error && ERROR_ID].filter(Boolean).join(' ')}>
        <legend>
          <h1 tabIndex={-1} className="text-h1 text-primary">
            What do you want to cover?
          </h1>
        </legend>
        <p id={HINT_ID} className="mt-sm text-body-lg text-secondary">
          Choose the cover that fits. You can pick one or both.
        </p>
        {error && (
          <div className="mt-xl">
            <FieldError id={ERROR_ID} message={error} ref={errorRef} focusable />
          </div>
        )}
        <div className="mt-xl flex flex-col gap-lg">
          {COVER_OPTIONS.map((option) => (
            <CoverCard
              key={option.id}
              id={`cover-${option.id}`}
              name="covers"
              value={option.id}
              checked={answers.covers.includes(option.id)}
              onChange={(event) => toggle(option.id, event.target.checked)}
              title={option.label}
              description={option.description}
              facts={option.facts}
              describedBy={error ? ERROR_ID : undefined}
              invalid={Boolean(error)}
            />
          ))}
        </div>
      </fieldset>

      {hasEquipment && (
        <TextField
          id="equipment-cover-amount"
          label="Equipment cover amount"
          hint="The cost to replace your ovens, mixers and other equipment kept at the shop."
          className="mt-xl"
          readOnly
          value={formatGBP(facts.cover.equipmentCover)}
        />
      )}

      <Alert title={`${facts.cover.exclusions[0]} is not covered`} className="mt-xl">
        Food or stock that goes off is not paid for by this policy.
      </Alert>

      <FormActions onBack={onBack} onStartAgain={onStartAgain} />
    </form>
  );
}
