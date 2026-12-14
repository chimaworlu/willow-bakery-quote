/** What every step screen receives from App. */
export type ScreenProps = {
  /** Null on the first step. */
  onBack: (() => void) | null;
  onNext: () => void;
};
