import type { ButtonHTMLAttributes } from 'react';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary';
};

const base =
  'inline-flex items-center justify-center gap-sm rounded-md px-xl py-md text-button transition-colors ' +
  'disabled:cursor-not-allowed disabled:bg-disabled disabled:text-disabled';

const variants = {
  primary: 'bg-brand text-on-brand hover:bg-brand-hover',
  secondary: 'border border-input bg-page text-primary hover:bg-subtle',
} as const;

/** Full width on phone, natural width from `sm` up (as in the design). */
export function Button({ variant = 'primary', type = 'button', className = '', ...props }: ButtonProps) {
  return (
    <button type={type} className={`${base} ${variants[variant]} w-full sm:w-auto ${className}`} {...props} />
  );
}
