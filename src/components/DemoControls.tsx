import { useId, useState, useSyncExternalStore } from 'react';
import { demoPaymentFailure } from '../services/payment.ts';
import { demoFailure, demoUpdateFailure, type DemoSwitch } from '../services/pricing.ts';

type DemoControlsProps = {
  /** Clears the saved draft and the quote and goes to step 1. */
  onReset: () => void;
  /** Opens the Replay instructions panel (the footer's second link). */
  onOpenReplayInstructions: () => void;
};

const FOOTER_LINK =
  '-mx-sm rounded-sm px-sm py-xs text-small text-muted underline underline-offset-[0.25em] hover:text-primary';

/**
 * The page footer: quiet controls for demos and the Replay instructions
 * link. Last in the page, so last in the Tab order (Demo controls, then Replay
 * instructions).
 * Only switches for features that exist.
 */
export function DemoControls({ onReset, onOpenReplayInstructions }: DemoControlsProps) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const titleId = useId();

  return (
    <footer className="border-t border-subtle px-lg py-lg md:px-2xl">
      <div className="mx-auto w-full max-w-page">
        <div className="flex flex-wrap gap-x-xl gap-y-sm">
          <button
            type="button"
            aria-expanded={open}
            aria-controls={panelId}
            onClick={() => setOpen((value) => !value)}
            className={FOOTER_LINK}
          >
            Demo controls
          </button>
          <button type="button" aria-haspopup="dialog" onClick={onOpenReplayInstructions} className={FOOTER_LINK}>
            Replay instructions
          </button>
        </div>
        {open && (
          <section
            id={panelId}
            aria-labelledby={titleId}
            className="@container mt-md flex max-w-form flex-col gap-lg rounded-lg border border-subtle bg-subtle p-lg"
          >
            <h2 id={titleId} className="text-small-strong text-primary">
              Demo controls
            </h2>
            <DemoSwitchRow
              label="Fail the next quote"
              hint="Fails the next quote once, then switches itself off."
              control={demoFailure}
            />
            <DemoSwitchRow
              label="Fail the next price update"
              hint="Fails the next price update after an edit once, then switches itself off."
              control={demoUpdateFailure}
            />
            <DemoSwitchRow
              label="Fail the next payment"
              hint="Fails the next payment once, then switches itself off."
              control={demoPaymentFailure}
            />
            <div>
              <button
                type="button"
                onClick={onReset}
                className="min-h-12 rounded-md border border-input bg-page px-lg py-sm text-small-strong text-primary hover:bg-muted"
              >
                Reset demo
              </button>
              <p className="mt-xs text-small text-muted">
                Clears saved answers, quotes and the purchase, turns all switches off, and starts again at step 1.
              </p>
            </div>
          </section>
        )}
      </div>
    </footer>
  );
}

type DemoSwitchRowProps = {
  label: string;
  hint: string;
  control: DemoSwitch;
};

/**
 * One labelled switch with its hint and a seen On/Off state. Side by side when
 * the panel is at least 20rem wide; with large text on a narrow screen the
 * switch moves under its label so neither is squeezed.
 */
function DemoSwitchRow({ label, hint, control }: DemoSwitchRowProps) {
  const on = useSyncExternalStore(control.subscribe, control.get, control.get);
  const labelId = useId();
  const hintId = useId();
  return (
    <div className="flex flex-col items-start gap-sm @xs:flex-row @xs:justify-between @xs:gap-lg">
      <div className="min-w-0">
        <p id={labelId} className="text-small-strong text-primary">
          {label}
        </p>
        <p id={hintId} className="mt-xs text-small text-muted">
          {hint}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-sm">
        {/* Seen state. Screen readers get it from aria-checked, so it is hidden from them. */}
        <span aria-hidden="true" className="text-small-strong text-primary">
          {on ? 'On' : 'Off'}
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-labelledby={labelId}
          aria-describedby={hintId}
          onClick={() => control.set(!on)}
          className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border-2 transition-colors ${
            on ? 'border-inverse bg-inverse' : 'border-input bg-page'
          }`}
        >
          <span
            aria-hidden="true"
            className={`inline-block size-4 rounded-full transition-transform motion-reduce:transition-none ${
              on ? 'translate-x-6 bg-page' : 'translate-x-0.5 bg-inverse'
            }`}
          />
        </button>
      </div>
    </div>
  );
}
