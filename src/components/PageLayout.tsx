import type { ReactNode, Ref } from 'react';

type PageLayoutProps = {
  mainId: string;
  mainRef?: Ref<HTMLElement>;
  /** The step's form column (max 40rem). */
  children: ReactNode;
  /** The side panel (26rem). Sits to the right on wide screens, below the form on phone. None: one centred column (design 6). */
  aside?: ReactNode;
};

/**
 * Form column and side panel from the design: 40rem + 4xl gap + 26rem,
 * centred, side by side from `lg`. One column on smaller screens.
 */
export function PageLayout({ mainId, mainRef, children, aside }: PageLayoutProps) {
  return (
    <div className="px-lg pt-xl pb-4xl md:px-2xl lg:pt-3xl">
      {aside ? (
        <div className="mx-auto grid w-full max-w-page gap-xl lg:grid-cols-[minmax(0,var(--container-form))_var(--container-aside)] lg:justify-between lg:gap-4xl">
          <main id={mainId} ref={mainRef} tabIndex={-1} className="min-w-0">
            {children}
          </main>
          <aside className="min-w-0">{aside}</aside>
        </div>
      ) : (
        <main id={mainId} ref={mainRef} tabIndex={-1} className="mx-auto w-full max-w-form min-w-0">
          {children}
        </main>
      )}
    </div>
  );
}
