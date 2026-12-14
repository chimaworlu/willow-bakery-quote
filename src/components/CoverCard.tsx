import type { ChangeEventHandler, Ref } from 'react';
import { ChoiceCard } from './ChoiceCard.tsx';

type CoverCardProps = {
  id: string;
  name: string;
  value: string;
  checked: boolean;
  onChange: ChangeEventHandler<HTMLInputElement>;
  title: string;
  description: string;
  /** Three label and value rows, e.g. Limit: Up to £1,000,000. */
  facts: readonly { label: string; value: string }[];
  describedBy?: string;
  invalid?: boolean;
  ref?: Ref<HTMLInputElement>;
};

/** A selectable cover: checkbox, title, plain-language description and three fact rows. */
export function CoverCard({ title, facts, ...props }: CoverCardProps) {
  return (
    <ChoiceCard type="checkbox" size="large" label={title} {...props}>
      <span className="mt-lg block border-t border-default pt-lg">
        <span className="grid grid-cols-[9rem_minmax(0,1fr)] gap-x-lg gap-y-sm text-small">
          {facts.map((fact) => (
            <span key={fact.label} className="contents">
              <span className="text-muted">{fact.label}</span>
              <span className="text-small-strong text-primary">{fact.value}</span>
            </span>
          ))}
        </span>
      </span>
    </ChoiceCard>
  );
}
