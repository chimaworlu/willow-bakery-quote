import { useId, type ReactNode } from 'react';

type SummaryCardProps = {
  title: string;
  /** Label and value rows. Pass rows or free content (children), or both. */
  rows?: readonly { label: string; value: string }[];
  children?: ReactNode;
  /** Shown at the right of the title, e.g. an "Edit answers" button (design 7). */
  action?: ReactNode;
  /** Shown between the title and the rows, e.g. the monthly price (design 11). */
  lead?: ReactNode;
};

/**
 * Side panel card ("What to expect", "Your quote so far").
 * Rows sit side by side from `sm`, label above value on phone.
 */
export function SummaryCard({ title, rows, children, action, lead }: SummaryCardProps) {
  const titleId = useId();
  const heading = (
    <h2 id={titleId} className="text-h3 text-primary">
      {title}
    </h2>
  );
  return (
    <section aria-labelledby={titleId} className="rounded-xl bg-subtle p-xl">
      {action ? (
        <div className="flex flex-wrap items-baseline justify-between gap-x-lg gap-y-sm">
          <div className="min-w-0">{heading}</div>
          <div className="shrink-0">{action}</div>
        </div>
      ) : (
        heading
      )}
      {lead}
      {rows && rows.length > 0 && (
        <dl className="mt-lg">
          {rows.map((row) => (
            <div
              key={row.label}
              className="border-b border-default py-md sm:grid sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:items-baseline sm:gap-lg"
            >
              <dt className="text-small text-muted">{row.label}</dt>
              <dd className="mt-xs text-body text-primary wrap-anywhere sm:mt-0">{row.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {children}
    </section>
  );
}
