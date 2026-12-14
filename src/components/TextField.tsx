import type { InputHTMLAttributes, Ref } from 'react';
import { FieldError } from './FieldError.tsx';

type TextFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'className'> & {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  ref?: Ref<HTMLInputElement>;
  /** Width of the whole field, e.g. 'max-w-60'. Full width by default. */
  className?: string;
};

/**
 * Label above, input, then hint and inline error below (as in the design).
 * The input is described by the hint and the error, and marked invalid when
 * there is an error. States: empty, filled, focus, error, disabled, read only.
 */
export function TextField({ id, label, hint, error, ref, className = '', ...inputProps }: TextFieldProps) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={`flex flex-col ${className}`}>
      <label htmlFor={id} className="text-small-strong text-primary">
        {label}
      </label>
      <input
        id={id}
        ref={ref}
        aria-describedby={describedBy}
        aria-invalid={error ? true : undefined}
        className={
          'mt-sm h-12 w-full rounded-md border bg-page px-lg text-body text-primary ' +
          'placeholder:text-muted disabled:cursor-not-allowed disabled:border-subtle disabled:bg-disabled disabled:text-disabled ' +
          (error ? 'border-error ring-1 ring-inset ring-(--border-color-error)' : 'border-input')
        }
        {...inputProps}
      />
      {hint && (
        <p id={hintId} className="mt-sm text-small text-muted">
          {hint}
        </p>
      )}
      {error && errorId && (
        <div className="mt-sm">
          <FieldError id={errorId} message={error} />
        </div>
      )}
    </div>
  );
}
