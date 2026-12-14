import logoUrl from '../assets/corgi-logo.svg';

type HeaderProps = {
  /** id of the <main> element the skip link jumps to. */
  mainId: string;
};

/**
 * Tab order: skip link, logo, then any header links, then the page.
 *
 * Header links (when added) need at least `px-sm py-xs` of padding, like the
 * logo link, and the header must not clip, so the 2px ring with its 2px
 * offset is always fully visible.
 */
export function Header({ mainId }: HeaderProps) {
  return (
    <>
      <a
        href={`#${mainId}`}
        className="sr-only focus:not-sr-only focus:fixed focus:top-sm focus:left-sm focus:z-50 focus:rounded-sm focus:bg-inverse focus:px-lg focus:py-md focus:text-button focus:text-inverse"
      >
        Skip to main content
      </a>
      <header className="border-b border-subtle bg-page">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-lg px-lg py-md md:px-xl">
          <a href="/" className="-mx-xs inline-flex rounded-sm p-xs">
            <img src={logoUrl} alt="Corgi, home" className="block h-6 w-auto" />
          </a>
        </div>
      </header>
    </>
  );
}
