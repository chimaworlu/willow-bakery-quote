type ProgressProps = {
  current: number;
  total: number;
  /** Name of the current part, shown on the right. */
  name: string;
};

/** "Step n of 5" with one segment per part and the part's name. */
export function Progress({ current, total, name }: ProgressProps) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-lg">
        <p className="text-small-strong text-primary">
          Step {current} of {total}
        </p>
        <p className="text-small text-secondary">{name}</p>
      </div>
      <ol className="mt-sm flex gap-xs" aria-hidden="true">
        {Array.from({ length: total }, (_, index) => (
          <li
            key={index}
            className={`h-1.5 flex-1 rounded-full ${index < current ? 'bg-brand' : 'bg-muted'}`}
          />
        ))}
      </ol>
    </div>
  );
}
