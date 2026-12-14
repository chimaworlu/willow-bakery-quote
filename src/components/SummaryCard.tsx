import type { ReactNode } from 'react';

type SummaryCardProps = {
  title: string;
  /** Label and value rows. Pass rows or free content (children), or both. */
  rows?: readonly { label: string; value: string }[];
  children?: ReactNode;
};

/**
 * Side panel card ("What to expect", "Your quote so far").
 * Rows sit side by side from `sm`, label above value on phone.
 */
export function SummaryCard({ title, rows, children }: SummaryCardProps) {
  return (
    <section aria-labelledby="summary-title" className="rounded-xl bg-subtle p-xl">
      <h2 id="summary-title" className="text-h3 text-primary">
        {title}
      </h2>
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
