import { useId } from 'react';

type DetailsCardProps = {
  title: string;
  rows: readonly { label: string; value: string }[];
  className?: string;
};

/** A bordered card of label and value rows ("What is covered", "What changed"). Label above value on phone. */
export function DetailsCard({ title, rows, className = '' }: DetailsCardProps) {
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className={`rounded-lg border border-default p-xl ${className}`}>
      <h2 id={titleId} className="text-h3 text-primary">
        {title}
      </h2>
      <dl className="mt-sm">
        {rows.map((row) => (
          <div
            key={row.label}
            className="border-b border-default py-lg sm:grid sm:grid-cols-[minmax(0,11rem)_minmax(0,1fr)] sm:items-baseline sm:gap-lg"
          >
            <dt className="text-small text-muted">{row.label}</dt>
            <dd className="mt-xs text-body text-primary wrap-anywhere sm:mt-0">{row.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
