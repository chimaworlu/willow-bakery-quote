import type { Ref, SelectHTMLAttributes } from 'react';
import { FieldError } from './FieldError.tsx';
import { ChevronDownIcon } from './icons.tsx';

type SelectFieldProps = Omit<SelectHTMLAttributes<HTMLSelectElement>, 'id' | 'className'> & {
  id: string;
  label: string;
  options: readonly { value: string; label: string }[];
  /** Shown as a first, empty choice when nothing is picked yet. */
  placeholder?: string;
  error?: string;
  ref?: Ref<HTMLSelectElement>;
};

/** A native select that looks like TextField: label above, inline error below. */
export function SelectField({ id, label, options, placeholder, error, ref, value, ...selectProps }: SelectFieldProps) {
  const errorId = error ? `${id}-error` : undefined;
  return (
    <div className="flex flex-col">
      <label htmlFor={id} className="text-small-strong text-primary">
        {label}
      </label>
      <div className="relative mt-sm">
        <select
          id={id}
          ref={ref}
          value={value}
          aria-describedby={errorId}
          aria-invalid={error ? true : undefined}
          className={
            'h-12 w-full appearance-none rounded-md border bg-page pr-3xl pl-lg text-body text-primary ' +
            (error ? 'border-error ring-1 ring-inset ring-(--border-color-error)' : 'border-input')
          }
          {...selectProps}
        >
          {(value === '' || value === undefined) && <option value="">{placeholder ?? 'Choose one'}</option>}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <span className="pointer-events-none absolute inset-y-0 right-lg flex items-center text-muted">
          <ChevronDownIcon />
        </span>
      </div>
      {error && errorId && (
        <div className="mt-sm">
          <FieldError id={errorId} message={error} />
        </div>
      )}
    </div>
  );
}
