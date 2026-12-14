import type { ButtonHTMLAttributes } from 'react';
import { SpinnerIcon } from './icons.tsx';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'tertiary';
  /** Shows a spinner next to the label and blocks clicks. Pass the label for the busy state as children. */
  loading?: boolean;
};

const base =
  'inline-flex min-h-12 items-center justify-center gap-sm rounded-md text-button transition-colors ' +
  'disabled:cursor-not-allowed';

const variants = {
  primary:
    'w-full px-xl py-md sm:w-auto bg-brand text-on-brand hover:bg-brand-hover ' +
    'disabled:bg-disabled disabled:text-disabled',
  secondary:
    'w-full px-xl py-md sm:w-auto border border-input bg-page text-primary hover:bg-subtle ' +
    'disabled:border-subtle disabled:bg-disabled disabled:text-disabled',
  tertiary:
    'px-sm py-xs text-link underline underline-offset-[0.25em] hover:decoration-[0.125em] ' +
    'disabled:text-disabled disabled:no-underline',
} as const;

/**
 * Primary and secondary are full width on phone and natural width from `sm` up.
 * Tertiary looks like a link. Loading disables the button and sets aria-busy;
 * pass the busy label ("Paying...") as children.
 */
export function Button({
  variant = 'primary',
  type = 'button',
  loading = false,
  disabled,
  className = '',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`${base} ${variants[variant]} ${className}`}
      {...props}
    >
      {loading && <SpinnerIcon />}
      {children}
    </button>
  );
}
