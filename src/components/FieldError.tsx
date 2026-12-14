import type { Ref } from 'react';
import { ErrorIcon } from './icons.tsx';

type FieldErrorProps = {
  id: string;
  message: string;
  /** For errors that take focus themselves (a group with no single field to focus). */
  ref?: Ref<HTMLParagraphElement>;
  focusable?: boolean;
};

/**
 * Inline field error under the field (the field keeps its red border):
 * error icon plus the message in red. The icon is aria-hidden; screen readers
 * hear a visually hidden "Error: " before the message instead, so the error
 * is never colour alone. Link it to the field with aria-describedby.
 */
export function FieldError({ id, message, ref, focusable = false }: FieldErrorProps) {
  return (
    <p
      id={id}
      ref={ref}
      tabIndex={focusable ? -1 : undefined}
      className="flex items-start gap-xs text-small-strong text-error"
    >
      <ErrorIcon className="mt-0.5 size-4 shrink-0" />
      <span className="min-w-0">
        <span className="sr-only">Error: </span>
        {message}
      </span>
    </p>
  );
}
