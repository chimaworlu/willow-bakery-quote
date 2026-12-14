import type { Ref } from 'react';

type FieldErrorProps = {
  id: string;
  message: string;
  /** For errors that take focus themselves (a group with no single field to focus). */
  ref?: Ref<HTMLParagraphElement>;
  focusable?: boolean;
};

/**
 * Inline field error: red text under the field (the field keeps its red
 * border). "Error: " is read by screen readers but not shown, so the error
 * is never colour alone. Link it to the field with aria-describedby.
 */
export function FieldError({ id, message, ref, focusable = false }: FieldErrorProps) {
  return (
    <p id={id} ref={ref} tabIndex={focusable ? -1 : undefined} className="text-small-strong text-error">
      <span className="sr-only">Error: </span>
      {message}
    </p>
  );
}
