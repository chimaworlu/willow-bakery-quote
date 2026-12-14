import type { ReactNode } from 'react';

/** What every step screen receives from App. */
export type ScreenProps = {
  /** Null on the first step. */
  onBack: (() => void) | null;
  onNext: () => void;
  /** A notice to show under the progress bar (Welcome back, Saved). */
  banner?: ReactNode;
  /** Set while a resumed draft's Welcome back notice is showing. */
  onStartAgain?: (() => void) | null;
};
