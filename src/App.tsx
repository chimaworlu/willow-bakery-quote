import { Header } from './components/Header.tsx';

const MAIN_ID = 'main-content';

export default function App() {
  return (
    <>
      <Header mainId={MAIN_ID} />
      {/* Step 2 adds the `step` state here and swaps views with conditional rendering. */}
      <main id={MAIN_ID} tabIndex={-1} className="mx-auto w-full max-w-5xl px-lg py-2xl md:px-xl" />
    </>
  );
}
