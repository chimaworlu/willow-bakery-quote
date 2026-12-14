import { useState, type FormEvent } from 'react';
import { flushSync } from 'react-dom';
import { BannerSlot } from '../components/BannerSlot.tsx';
import { FormActions } from '../components/FormActions.tsx';
import { Progress } from '../components/Progress.tsx';
import { TextField } from '../components/TextField.tsx';
import { progressFor } from '../data/steps.ts';
import { digitsOnly, validateDetails } from '../data/validation.ts';
import { useAnswers } from '../state/answers.ts';
import type { ScreenProps } from './screen.ts';

/** Fields that can have errors, in page order (the first invalid one gets focus). */
const FIELD_IDS = { businessName: 'business-name', contactEmail: 'contact-email', tradingSince: 'trading-since' } as const;

/** Screen 2 (designs 2 and P2). Activity was answered on screen 1 and is not asked again. */
export function DetailsScreen({ onBack, onNext, banner, onStartAgain }: ScreenProps) {
  const { answers, update } = useAnswers();
  const [showErrors, setShowErrors] = useState(false);
  const errors = showErrors ? validateDetails(answers) : {};

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const found = validateDetails(answers);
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
      <Progress {...progressFor('details')!} />
      <BannerSlot>{banner}</BannerSlot>
      <h1 tabIndex={-1} className="mt-xl text-h1 text-primary">
        Tell us about your business
      </h1>
      <p className="mt-sm text-body-lg text-secondary">We'll use these details on your quote and your policy.</p>

      <div className="mt-xl flex flex-col gap-xl">
        <TextField
          id={FIELD_IDS.businessName}
          label="Business name"
          autoComplete="organization"
          placeholder="e.g. Rose Lane Florist"
          value={answers.businessName}
          onChange={(event) => update({ businessName: event.target.value })}
          error={errors.businessName}
        />
        <TextField
          id="business-address"
          label="Business address"
          autoComplete="street-address"
          placeholder="e.g. 12 High Street, Bristol, BS1 1AA"
          value={answers.businessAddress}
          onChange={(event) => update({ businessAddress: event.target.value })}
        />
        <div className="grid items-start gap-xl sm:grid-cols-2 sm:gap-lg">
          <TextField
            id="contact-name"
            label="Contact name"
            autoComplete="name"
            value={answers.contactName}
            onChange={(event) => update({ contactName: event.target.value })}
          />
          <TextField
            id={FIELD_IDS.contactEmail}
            label="Contact email"
            type="email"
            autoComplete="email"
            placeholder="e.g. name@example.com"
            spellCheck={false}
            value={answers.contactEmail}
            onChange={(event) => update({ contactEmail: event.target.value })}
            error={errors.contactEmail}
          />
        </div>
        <TextField
          id={FIELD_IDS.tradingSince}
          label="Trading since"
          hint="The year you started trading."
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={4}
          placeholder="e.g. 2020"
          autoComplete="off"
          className="sm:max-w-60"
          value={answers.tradingSince}
          onChange={(event) => update({ tradingSince: digitsOnly(event.target.value) })}
          error={errors.tradingSince}
        />
      </div>

      <FormActions onBack={onBack} onStartAgain={onStartAgain} />
    </form>
  );
}
