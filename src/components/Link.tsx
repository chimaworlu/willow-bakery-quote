import type { AnchorHTMLAttributes } from 'react';

type LinkProps = AnchorHTMLAttributes<HTMLAnchorElement>;

/** Inline text link. Opens in the same tab unless told otherwise. */
export function Link({ className = '', ...props }: LinkProps) {
  return (
    <a
      className={`rounded-sm text-link underline underline-offset-[0.25em] hover:decoration-[0.125em] ${className}`}
      {...props}
    />
  );
}
