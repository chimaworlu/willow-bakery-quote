import type { ChangeEventHandler, ReactNode, Ref } from 'react';
import { CheckIcon } from './icons.tsx';

type ChoiceCardProps = {
  type: 'radio' | 'checkbox';
  id: string;
  name: string;
  value: string;
  checked: boolean;
  onChange: ChangeEventHandler<HTMLInputElement>;
  label: string;
  description?: string;
  /** Extra content under the description, still part of the clickable card. */
  children?: ReactNode;
  /** ids of anything else that describes this choice, such as the group's error. */
  describedBy?: string;
  invalid?: boolean;
  ref?: Ref<HTMLInputElement>;
  /** Text style for the label: body-strong for answers, h3 for cover cards. */
  size?: 'default' | 'large';
};

/**
 * A whole-card radio or checkbox. The real input is visually hidden but
 * focusable; the card shows the focus ring (see .choice-card in index.css)
 * and the checked state. Put radio cards inside a fieldset with a legend.
 */
export function ChoiceCard({
  type,
  id,
  name,
  value,
  checked,
  onChange,
  label,
  description,
  children,
  describedBy,
  invalid,
  ref,
  size = 'default',
}: ChoiceCardProps) {
  const labelId = `${id}-label`;
  const descriptionId = description ? `${id}-description` : undefined;
  const extraId = children ? `${id}-extra` : undefined;
  const describedByIds = [descriptionId, extraId, describedBy].filter(Boolean).join(' ') || undefined;
  const large = size === 'large';

  return (
    <label
      htmlFor={id}
      className={
        'choice-card relative block cursor-pointer rounded-lg border-2 bg-page px-xl transition-colors ' +
        'border-default hover:border-input has-checked:border-brand has-checked:bg-brand-subtle ' +
        (large ? 'py-xl' : 'py-lg')
      }
    >
      <span className={`flex ${large ? 'items-center gap-md' : 'items-start gap-lg'}`}>
        <input
          id={id}
          ref={ref}
          type={type}
          name={name}
          value={value}
          checked={checked}
          onChange={onChange}
          aria-labelledby={labelId}
          aria-describedby={describedByIds}
          aria-invalid={invalid || undefined}
          className="peer sr-only"
        />
        {type === 'radio' ? (
          <span
            aria-hidden="true"
            className="flex size-6 shrink-0 items-center justify-center rounded-full border-2 border-input bg-page peer-checked:border-focus peer-checked:[&>span]:block"
          >
            <span className="hidden size-3 rounded-full bg-inverse" />
          </span>
        ) : (
          <span
            aria-hidden="true"
            className="flex size-6 shrink-0 items-center justify-center rounded-sm border-2 border-input bg-page text-inverse peer-checked:border-focus peer-checked:bg-inverse"
          >
            <CheckIcon />
          </span>
        )}
        <span className="min-w-0">
          <span id={labelId} className={`block ${large ? 'text-h3' : 'text-body-strong'} text-primary`}>
            {label}
          </span>
          {description && !large && (
            <span id={descriptionId} className="mt-xs block text-small text-secondary">
              {description}
            </span>
          )}
        </span>
      </span>
      {description && large && (
        <span id={descriptionId} className="mt-lg block text-body text-secondary">
          {description}
        </span>
      )}
      {children && (
        <span id={extraId} className="block">
          {children}
        </span>
      )}
    </label>
  );
}
