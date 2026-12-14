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
  /** Label and value rows, e.g. Limit: Up to £1,000,000. */
  facts: readonly { label: string; value: string }[];
  describedBy?: string;
  invalid?: boolean;
  ref?: Ref<HTMLInputElement>;
};

/** A selectable cover: checkbox, title, plain-language description and its fact rows. */
export function CoverCard({ title, facts, ...props }: CoverCardProps) {
  return (
    <ChoiceCard type="checkbox" size="large" label={title} {...props}>
      {/*
        Label and value side by side when the card has room (18rem, so it
        follows the font size), label above value when it does not.
      */}
      <span className="@container mt-lg block border-t border-default pt-lg">
        <span className="flex flex-col gap-sm text-small">
          {facts.map((fact) => (
            <span key={fact.label} className="block @[18rem]:grid @[18rem]:grid-cols-[9rem_minmax(0,1fr)] @[18rem]:gap-x-lg">
              <span className="block text-muted">{fact.label}</span>
              <span className="block text-small-strong text-primary wrap-anywhere">{fact.value}</span>
            </span>
          ))}
        </span>
      </span>
    </ChoiceCard>
  );
}
