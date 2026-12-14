import type { ButtonHTMLAttributes } from 'react';
import { SpinnerIcon } from './icons.tsx';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'tertiary';
  /** Shows a spinner next to the label and blocks clicks. Pass the label for the busy state as children. */
  loading?: boolean;
  /** Primary and secondary only: stay full width on every screen size (as in the edit panel). */
  fullWidth?: boolean;
};

const base = 'inline-flex items-center justify-center gap-sm rounded-md transition-colors disabled:cursor-not-allowed';

const variants = {
  primary:
    'min-h-12 w-full px-xl py-md text-button bg-brand text-on-brand hover:bg-brand-hover ' +
    'disabled:bg-disabled disabled:text-disabled ' +
    'aria-disabled:cursor-not-allowed aria-disabled:bg-disabled aria-disabled:text-disabled aria-disabled:hover:bg-disabled',
  secondary:
    'min-h-12 w-full px-xl py-md text-button border border-input bg-page text-primary hover:bg-subtle ' +
    'disabled:border-subtle disabled:bg-disabled disabled:text-disabled ' +
    'aria-disabled:cursor-not-allowed aria-disabled:border-subtle aria-disabled:bg-disabled aria-disabled:text-disabled aria-disabled:hover:bg-disabled',
  tertiary:
    '-mx-sm px-sm py-xs text-body-strong text-link underline-offset-[0.25em] hover:underline ' +
    'disabled:text-disabled disabled:no-underline',
} as const;

/**
 * Primary and secondary are full width on phone and natural width from `sm` up.
 * They also look disabled with aria-disabled="true": unlike `disabled`, the
 * button stays in the Tab order so its description (why it is not available
 * yet) can be read. The caller decides what a click does then.
 * Tertiary looks like a link (as in P4 and design 5): no underline until hover,
 * with padding (pulled back by a negative margin) so its focus ring has room. Loading disables the button and sets aria-busy;
 * pass the busy label ("Paying...") as children.
 */
export function Button({
  variant = 'primary',
  type = 'button',
  loading = false,
  fullWidth = false,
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
      className={`${base} ${variants[variant]} ${variant !== 'tertiary' && !fullWidth ? 'sm:w-auto' : ''} ${className}`}
      {...props}
    >
      {loading && <SpinnerIcon />}
      {children}
    </button>
  );
}
