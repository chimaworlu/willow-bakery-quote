import type { InputHTMLAttributes, ReactNode, Ref } from 'react';
import { CheckIcon } from './icons.tsx';

type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'id' | 'className'> & {
  id: string;
  label: ReactNode;
  ref?: Ref<HTMLInputElement>;
};

/**
 * A single checkbox with its label to the right (designs 11 and 11b). The
 * box is the real input, restyled, so the focus ring is drawn on it and is
 * never clipped.
 */
export function Checkbox({ id, label, ref, ...inputProps }: CheckboxProps) {
  return (
    <div className="flex items-start gap-md">
      <span className="relative flex shrink-0">
        <input
          id={id}
          ref={ref}
          type="checkbox"
          className="peer size-6 cursor-pointer appearance-none rounded-sm border-2 border-input bg-page checked:border-focus checked:bg-inverse"
          {...inputProps}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 hidden items-center justify-center text-inverse peer-checked:flex"
        >
          <CheckIcon />
        </span>
      </span>
      <label htmlFor={id} className="min-w-0 cursor-pointer text-body text-primary">
        {label}
      </label>
    </div>
  );
}
