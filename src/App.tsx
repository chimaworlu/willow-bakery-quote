import { useRef, useState } from 'react';
import { AsidePlaceholder } from './components/AsidePlaceholder.tsx';
import { Header } from './components/Header.tsx';
import { PageLayout } from './components/PageLayout.tsx';
import { nextStep, previousStep } from './data/steps.ts';
import { useStepEngine } from './hooks/useStepEngine.ts';
import { StepView } from './views/StepView.tsx';

const MAIN_ID = 'main-content';

export default function App() {
  const mainRef = useRef<HTMLElement>(null);
  const { step, goTo, goBack } = useStepEngine(mainRef);

  // The edit panel is not a step: it will open over the current step. Unused for now.
  const [editOpen] = useState(false);

  const next = nextStep(step);
  const hasPrevious = previousStep(step) !== null;

  return (
    <>
      <Header mainId={MAIN_ID} />
      <PageLayout mainId={MAIN_ID} mainRef={mainRef} aside={<AsidePlaceholder />}>
        <div data-edit-open={editOpen}>
          <StepView
            key={step}
            step={step}
            onBack={hasPrevious ? goBack : null}
            onNext={next ? () => goTo(next) : null}
          />
        </div>
      </PageLayout>
    </>
  );
}
