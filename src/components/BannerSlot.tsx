import type { ReactNode } from 'react';

/**
 * Where a screen shows its notice, under the progress bar. The live region is
 * always in the page, so a notice added later (Saved) is read out by screen
 * readers; it is empty, and takes no space, when there is nothing to say.
 */
export function BannerSlot({ children }: { children?: ReactNode }) {
  return (
    <div role="status" aria-live="polite">
      {children && <div className="mt-xl">{children}</div>}
    </div>
  );
}
