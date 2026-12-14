import { useEffect, useState, type ReactNode } from 'react';
import { BannerSlot } from './BannerSlot.tsx';
import { SpinnerIcon, SuccessIcon } from './icons.tsx';

type LoadingChecklistProps = {
  /** The progress bar for the step. */
  progress: ReactNode;
  banner?: ReactNode;
  title: string;
  intro: string;
  /** Three steps, ticked off as time passes ("Pricing your cover"). */
  items: readonly [string, string, string];
};

/** When each item starts, in ms after the screen appears (the request takes about 2.5 seconds). */
const STARTS = [0, 700, 1700];

/**
 * The loading view of screens 6 and 9: spinner, h1, intro and a checklist
 * that ticks as time passes. Each item says its state in words ("done",
 * "in progress", "waiting"), not by icon alone.
 */
export function LoadingChecklist({ progress, banner, title, intro, items }: LoadingChecklistProps) {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    const started = Date.now();
    const timer = window.setInterval(() => setElapsed(Date.now() - started), 200);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div>
      {progress}
      <BannerSlot>{banner}</BannerSlot>
      <SpinnerIcon className="mt-xl size-12 text-primary" />
      <h1 tabIndex={-1} className="mt-xl text-h1 text-primary">
        {title}
      </h1>
      <p className="mt-lg text-body-lg text-secondary">{intro}</p>
      <ul className="mt-xl flex flex-col gap-md">
        {items.map((item, index) => {
          const next = STARTS[index + 1] ?? Infinity;
          const state = elapsed >= next ? 'done' : elapsed >= STARTS[index] ? 'in progress' : 'waiting';
          return (
            <li key={item} className="flex items-center gap-md">
              {state === 'done' ? (
                <SuccessIcon className="size-6 shrink-0 text-success" />
              ) : state === 'in progress' ? (
                <SpinnerIcon className="size-6 shrink-0 text-primary" />
              ) : (
                <span aria-hidden="true" className="size-6 shrink-0 rounded-full border-2 border-input" />
              )}
              <span className={`min-w-0 ${state === 'waiting' ? 'text-body text-muted' : 'text-body-strong text-primary'}`}>
                {item}, {state}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
