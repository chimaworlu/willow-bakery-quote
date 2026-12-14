import type { ReactNode } from 'react';
import { ErrorIcon, InfoIcon, SuccessIcon, WarningIcon } from './icons.tsx';

type AlertProps = {
  variant?: 'info' | 'success' | 'warning' | 'error';
  title: string;
  children?: ReactNode;
  className?: string;
  /**
   * Make the title the first thing read when the step appears (P6): it can
   * take focus, and the step engine moves focus to it instead of the h1.
   */
  focusTitle?: boolean;
};

const styles = {
  info: { box: 'border-default bg-subtle', tone: 'text-primary', Icon: InfoIcon, label: 'Information' },
  success: { box: 'border-success bg-success-subtle', tone: 'text-success', Icon: SuccessIcon, label: 'Success' },
  warning: { box: 'border-warning bg-warning-subtle', tone: 'text-warning', Icon: WarningIcon, label: 'Warning' },
  error: { box: 'border-error bg-error-subtle', tone: 'text-error', Icon: ErrorIcon, label: 'Error' },
} as const;

/**
 * A boxed message with an icon and a title. The icon and title take the
 * variant's colour (as in P8); the kind is also given in words for screen readers.
 */
export function Alert({ variant = 'info', title, children, className = '', focusTitle = false }: AlertProps) {
  const { box, tone, Icon, label } = styles[variant];
  return (
    <div className={`flex gap-md rounded-lg border p-lg ${box} ${className}`}>
      <span className={`shrink-0 ${tone}`}>
        <Icon />
      </span>
      <div className="min-w-0">
        <p
          className={`text-body-strong ${tone}`}
          tabIndex={focusTitle ? -1 : undefined}
          data-step-focus={focusTitle || undefined}
        >
          <span className="sr-only">{label}: </span>
          {title}
        </p>
        {children && <div className="mt-xs text-small text-secondary">{children}</div>}
      </div>
    </div>
  );
}
