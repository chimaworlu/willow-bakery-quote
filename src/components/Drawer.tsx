import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { CloseIcon } from './icons.tsx';

type DrawerProps = {
  title: string;
  /** Called by the X button and Escape. The scrim does not close it, so typed input is never lost by a stray click. */
  onClose: () => void;
  children: ReactNode;
};

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * A modal panel (designs 8 and M8): a drawer from the right on wide screens,
 * a bottom sheet that scrolls inside itself on phone. Render it only while
 * open. It focuses its title, keeps Tab inside, closes on Escape, locks the
 * page scroll, and gives focus back to whatever opened it.
 */
export function Drawer({ title, onClose, children }: DrawerProps) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  // Whatever had focus when the drawer opened (the Edit button), to return to on close.
  const [opener] = useState(() => document.activeElement as HTMLElement | null);

  useEffect(() => {
    const root = document.getElementById('root');
    const html = document.documentElement;
    const overflow = html.style.overflow;
    root?.setAttribute('inert', '');
    html.style.overflow = 'hidden';
    titleRef.current?.focus();
    return () => {
      root?.removeAttribute('inert');
      html.style.overflow = overflow;
      // If the opener is gone (the step changed), the new step's h1 takes focus instead.
      if (opener?.isConnected) opener.focus();
    };
  }, [opener]);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') {
      event.preventDefault();
      onClose();
      return;
    }
    if (event.key !== 'Tab' || !panelRef.current) return;
    const items = [...panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)];
    if (items.length === 0) return;
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    if (event.shiftKey && (active === first || active === titleRef.current)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end md:items-stretch md:justify-end">
      <div aria-hidden="true" className="absolute inset-0 bg-scrim" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onKeyDown={onKeyDown}
        className={
          'relative flex max-h-[90dvh] w-full min-w-0 flex-col overflow-y-auto overscroll-contain rounded-t-xl bg-page px-lg pt-xl pb-xl ' +
          'md:h-full md:max-h-none md:max-w-drawer md:rounded-none md:px-xl'
        }
      >
        <div className="flex items-start justify-between gap-lg">
          <h2 id={titleId} ref={titleRef} tabIndex={-1} className="min-w-0 text-h2 text-primary">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-md border border-input bg-page text-primary hover:bg-subtle"
          >
            <CloseIcon />
            <span className="sr-only">Close</span>
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}
