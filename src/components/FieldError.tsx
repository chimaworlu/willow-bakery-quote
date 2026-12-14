import type { Ref } from 'react';
import { ErrorIcon } from './icons.tsx';

type FieldErrorProps = {
  id: string;
  message: string;
  /** For errors that take focus themselves (a group with no single field to focus). */
  ref?: Ref<HTMLParagraphElement>;
  focusable?: boolean;
};

/** Inline error: an icon plus words, never colour alone. Link it with aria-describedby. */
export function FieldError({ id, message, ref, focusable = false }: FieldErrorProps) {
  return (
    <p
      id={id}
      ref={ref}
      tabIndex={focusable ? -1 : undefined}
      className="flex items-start gap-xs text-small-strong text-error"
    >
      <ErrorIcon className="mt-0.5 size-4 shrink-0" />
      <span>{message}</span>
    </p>
  );
}
