import { useState, type FormEvent } from 'react';
import { flushSync } from 'react-dom';
import { Alert } from '../components/Alert.tsx';
import { Button } from '../components/Button.tsx';
import { Drawer } from '../components/Drawer.tsx';
import { SelectField } from '../components/SelectField.tsx';
import { TextField } from '../components/TextField.tsx';
import { formatDateLong, parseDateInput } from '../data/dates.ts';
import { formatGBP } from '../data/facts.ts';
import { CLAIMS_OPTIONS, CLAIMS_SHORT, type ClaimsId } from '../data/options.ts';
import { parseWholePounds } from '../data/validation.ts';
import { useAnswers } from '../state/answers.ts';
import { EDIT_FIELDS, editDraftFrom, validateEditDraft, type EditDraft } from '../state/editAnswers.ts';

type EditAnswersPanelProps = {
  /** X, Cancel and Escape: discard the draft. */
  onClose: () => void;
  /** After Save: whether anything really changed. */
  onSaved: (changed: boolean) => void;
};

const FIELD_IDS: Record<(typeof EDIT_FIELDS)[number], string> = {
  annualTurnover: 'edit-annual-turnover',
  employees: 'edit-employees',
  previousClaims: 'edit-previous-claims',
  coverStart: 'edit-cover-start',
};

const CLAIMS_CHOICES = CLAIMS_OPTIONS.map((option) => ({ value: option.id, label: CLAIMS_SHORT[option.id] }));

/**
 * Edit your answers (designs 8, P3, M8, MP3). Works on a local copy; the real
 * answers change only on Save. Used on Your quote and, later, on Review.
 */
export function EditAnswersPanel({ onClose, onSaved }: EditAnswersPanelProps) {
  const { answers, saveEdit } = useAnswers();
  const [draft, setDraft] = useState<EditDraft>(() => editDraftFrom(answers));
  const [showErrors, setShowErrors] = useState(false);
  const errors = showErrors ? validateEditDraft(draft) : {};
  const change = (patch: Partial<EditDraft>) => setDraft((current) => ({ ...current, ...patch }));

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const result = saveEdit(draft);
    if (result.kind === 'invalid') {
      // Keep what was typed, show every error, focus the first problem.
      flushSync(() => setShowErrors(true));
      const first = EDIT_FIELDS.find((field) => result.errors[field]);
      if (first) document.getElementById(FIELD_IDS[first])?.focus();
      return;
    }
    onSaved(result.kind === 'changed');
  }

  return (
    <Drawer title="Edit your answers" onClose={onClose}>
      <p className="mt-lg text-body text-secondary">
        Change anything that is wrong. Your other answers stay as they are.
      </p>
      <form noValidate onSubmit={onSubmit} className="mt-xl flex flex-col gap-xl">
        <TextField
          id={FIELD_IDS.annualTurnover}
          label="Annual turnover"
          inputMode="numeric"
          autoComplete="off"
          value={draft.annualTurnoverText}
          onChange={(event) => change({ annualTurnoverText: event.target.value })}
          onBlur={() => {
            // Tidy a valid amount to "£180,000"; leave anything else exactly as typed.
            const amount = parseWholePounds(draft.annualTurnoverText);
            if (amount !== null && amount > 0) change({ annualTurnoverText: formatGBP(amount) });
          }}
          error={errors.annualTurnover}
        />
        <TextField
          id={FIELD_IDS.employees}
          label="Number of employees"
          hint="Count everyone who works for you, including part-time staff."
          inputMode="numeric"
          autoComplete="off"
          value={draft.employeesText}
          onChange={(event) => change({ employeesText: event.target.value })}
          error={errors.employees}
        />
        <SelectField
          id={FIELD_IDS.previousClaims}
          label="Previous claims"
          options={CLAIMS_CHOICES}
          value={draft.previousClaims ?? ''}
          onChange={(event) => change({ previousClaims: (event.target.value || null) as ClaimsId | null })}
          error={errors.previousClaims}
        />
        <TextField
          id={FIELD_IDS.coverStart}
          label="Cover start date"
          autoComplete="off"
          value={draft.coverStartText}
          onChange={(event) => change({ coverStartText: event.target.value })}
          onBlur={() => {
            // Tidy a readable date to "7 December 2026"; leave anything else as typed.
            const date = parseDateInput(draft.coverStartText);
            if (date) change({ coverStartText: formatDateLong(date) });
          }}
          error={errors.coverStart}
        />
        <Alert title="Your price may change">We will work out your price again when you save.</Alert>
        <div className="flex flex-col gap-md">
          <Button type="submit" fullWidth>
            Save and update price
          </Button>
          <Button variant="secondary" fullWidth onClick={onClose}>
            Cancel
          </Button>
        </div>
      </form>
    </Drawer>
  );
}
