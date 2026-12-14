import { useRef, useState, type FormEvent } from 'react';
import { flushSync } from 'react-dom';
import { ChoiceCard } from '../components/ChoiceCard.tsx';
import { FieldError } from '../components/FieldError.tsx';
import { BannerSlot } from '../components/BannerSlot.tsx';
import { FormActions } from '../components/FormActions.tsx';
import { Progress } from '../components/Progress.tsx';
import { ACTIVITY_OPTIONS } from '../data/options.ts';
import { progressFor } from '../data/steps.ts';
import { validateActivity } from '../data/validation.ts';
import { useAnswers } from '../state/answers.ts';
import type { ScreenProps } from './screen.ts';

const ERROR_ID = 'activity-error';
const HINT_ID = 'activity-hint';

/** Screen 1 (designs 1, M1 and P1). */
export function ActivityScreen({ onBack, onNext, banner, onStartAgain }: ScreenProps) {
  const { answers, update } = useAnswers();
  const [showErrors, setShowErrors] = useState(false);
  const errorRef = useRef<HTMLParagraphElement>(null);
  const error = showErrors ? validateActivity(answers) : null;

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (validateActivity(answers)) {
      flushSync(() => setShowErrors(true));
      errorRef.current?.focus();
      return;
    }
    onNext();
  }

  return (
    <form noValidate onSubmit={onSubmit}>
      <Progress {...progressFor('activity')!} />
      <BannerSlot>{banner}</BannerSlot>
      <fieldset className="mt-xl min-w-0" aria-describedby={[HINT_ID, error && ERROR_ID].filter(Boolean).join(' ')}>
        <legend>
          <h1 tabIndex={-1} className="text-h1 text-primary">
            What does your business do?
          </h1>
        </legend>
        <p id={HINT_ID} className="mt-sm text-body-lg text-secondary">
          Pick the option that fits best. Don't worry, you can change it later.
        </p>
        {error && (
          <div className="mt-xl">
            <FieldError id={ERROR_ID} message={error} ref={errorRef} focusable />
          </div>
        )}
        <div className="mt-xl flex flex-col gap-md">
          {ACTIVITY_OPTIONS.map((option) => (
            <ChoiceCard
              key={option.id}
              type="radio"
              id={`activity-${option.id}`}
              name="activity"
              value={option.id}
              checked={answers.activity === option.id}
              onChange={() => update({ activity: option.id })}
              label={option.label}
              description={option.description}
              describedBy={error ? ERROR_ID : undefined}
              invalid={Boolean(error)}
            />
          ))}
        </div>
      </fieldset>
      <FormActions onBack={onBack} onStartAgain={onStartAgain} />
    </form>
  );
}
