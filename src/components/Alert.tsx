import type { ReactNode } from 'react';
import { ErrorIcon, InfoIcon, SuccessIcon, WarningIcon } from './icons.tsx';

type AlertProps = {
  variant?: 'info' | 'success' | 'warning' | 'error';
  title: string;
  children?: ReactNode;
  className?: string;
};

const styles = {
  info: { box: 'border-default bg-subtle', icon: 'text-primary', Icon: InfoIcon, label: 'Information' },
  success: { box: 'border-success bg-success-subtle', icon: 'text-success', Icon: SuccessIcon, label: 'Success' },
  warning: { box: 'border-warning bg-warning-subtle', icon: 'text-warning', Icon: WarningIcon, label: 'Warning' },
  error: { box: 'border-error bg-error-subtle', icon: 'text-error', Icon: ErrorIcon, label: 'Error' },
} as const;

/** A boxed message with an icon and a title. The kind is also given in words for screen readers. */
export function Alert({ variant = 'info', title, children, className = '' }: AlertProps) {
  const { box, icon, Icon, label } = styles[variant];
  return (
    <div className={`flex gap-md rounded-lg border p-lg ${box} ${className}`}>
      <span className={`shrink-0 ${icon}`}>
        <Icon />
      </span>
      <div>
        <p className="text-body-strong text-primary">
          <span className="sr-only">{label}: </span>
          {title}
        </p>
        {children && <div className="mt-xs text-small text-secondary">{children}</div>}
      </div>
    </div>
  );
}
