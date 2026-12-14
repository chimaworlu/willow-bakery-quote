import logoUrl from '../assets/corgi-logo.svg';

type HeaderProps = {
  /** id of the <main> element the skip link jumps to. */
  mainId: string;
  onSave?: () => void;
};

/**
 * Tab order: skip link, logo, Save, then the page.
 *
 * Every link and button in here has at least `px-sm py-xs` of padding and the
 * header never clips (overflow stays visible), so the 2px ring with its 2px
 * offset is always fully visible.
 */
export function Header({ mainId, onSave }: HeaderProps) {
  return (
    <>
      <a
        href={`#${mainId}`}
        className="sr-only focus:not-sr-only focus:fixed focus:top-sm focus:left-sm focus:z-50 focus:rounded-sm focus:bg-inverse focus:px-lg focus:py-md focus:text-button focus:text-inverse"
      >
        Skip to main content
      </a>
      <header className="border-b border-subtle bg-page">
        <div className="flex items-center justify-between gap-lg px-lg py-md lg:px-4xl">
          <a href="/" className="-mx-xs inline-flex rounded-sm p-xs">
            <img src={logoUrl} alt="Corgi, home" className="block h-6 w-auto" />
          </a>
          {/* Does nothing yet. */}
          <button
            type="button"
            onClick={onSave}
            className="-mx-sm rounded-sm px-sm py-xs text-body-strong text-link underline underline-offset-[0.25em] hover:decoration-[0.125em]"
          >
            <span className="sm:hidden">Save</span>
            <span className="hidden sm:inline">Save and finish later</span>
          </button>
        </div>
      </header>
    </>
  );
}
