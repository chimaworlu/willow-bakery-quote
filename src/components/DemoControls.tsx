import { useId, useState, useSyncExternalStore } from 'react';
import { demoFailure } from '../services/pricing.ts';

type DemoControlsProps = {
  /** Clears the saved draft and the quote and goes to step 1. */
  onReset: () => void;
};

/**
 * Quiet footer controls for demos. Last in the page, so last in the Tab
 * order. Only switches for features that exist.
 */
export function DemoControls({ onReset }: DemoControlsProps) {
  const [open, setOpen] = useState(false);
  const failNext = useSyncExternalStore(demoFailure.subscribe, demoFailure.get, demoFailure.get);
  const panelId = useId();
  const titleId = useId();
  const switchLabelId = useId();
  const switchHintId = useId();

  return (
    <footer className="border-t border-subtle px-lg py-lg md:px-2xl">
      <div className="mx-auto w-full max-w-page">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((value) => !value)}
          className="-mx-sm rounded-sm px-sm py-xs text-small text-muted underline underline-offset-[0.25em] hover:text-primary"
        >
          Demo controls
        </button>
        {open && (
          <section
            id={panelId}
            aria-labelledby={titleId}
            className="mt-md flex max-w-form flex-col gap-lg rounded-lg border border-subtle bg-subtle p-lg"
          >
            <h2 id={titleId} className="text-small-strong text-primary">
              Demo controls
            </h2>
            <div className="flex items-start justify-between gap-lg">
              <div className="min-w-0">
                <p id={switchLabelId} className="text-small-strong text-primary">
                  Fail the next quote
                </p>
                <p id={switchHintId} className="mt-xs text-small text-muted">
                  Fails the next quote once, then switches itself off.
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-sm">
                {/* Seen state. Screen readers get it from aria-checked, so it is hidden from them. */}
                <span aria-hidden="true" className="text-small-strong text-primary">
                  {failNext ? 'On' : 'Off'}
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={failNext}
                  aria-labelledby={switchLabelId}
                  aria-describedby={switchHintId}
                  onClick={() => demoFailure.set(!failNext)}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border-2 transition-colors ${
                    failNext ? 'border-inverse bg-inverse' : 'border-input bg-page'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`inline-block size-4 rounded-full transition-transform motion-reduce:transition-none ${
                      failNext ? 'translate-x-6 bg-page' : 'translate-x-0.5 bg-inverse'
                    }`}
                  />
                </button>
              </div>
            </div>
            <div>
              <button
                type="button"
                onClick={onReset}
                className="min-h-12 rounded-md border border-input bg-page px-lg py-sm text-small-strong text-primary hover:bg-muted"
              >
                Reset demo
              </button>
              <p className="mt-xs text-small text-muted">Clears saved answers and the quote, and starts again at step 1.</p>
            </div>
          </section>
        )}
      </div>
    </footer>
  );
}
