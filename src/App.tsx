import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert } from './components/Alert.tsx';
import { Header } from './components/Header.tsx';
import { PageLayout } from './components/PageLayout.tsx';
import { EDIT_SECTIONS, FIRST_STEP, continueFrom, previousStep, progressFor, type EditSection, type StepId } from './data/steps.ts';
import { useStepEngine } from './hooks/useStepEngine.ts';
import { AnswersProvider } from './state/AnswersProvider.tsx';
import { hasAnyAnswers, useAnswers } from './state/answers.ts';
import { nextUnfinishedStep } from './state/resume.ts';
import { loadDraft, resetDraft, saveDraft, type Draft } from './state/storage.ts';
import { StepAside } from './views/StepAside.tsx';
import { StepView } from './views/StepView.tsx';

const MAIN_ID = 'main-content';

/** A notice belongs to the step it was shown on, so it goes away when the step changes. */
type Notice = { kind: 'welcome' | 'saved' | 'save-failed'; step: StepId } | null;

/** Step number (1 to 5) that a draft with these answers would reopen at. */
function resumeNumber(step: StepId): number {
  return progressFor(step)?.current ?? 5;
}

export default function App() {
  // Read the saved draft once, before the first render.
  const [draft] = useState<Draft | null>(() => {
    const saved = loadDraft();
    return saved && hasAnyAnswers(saved.answers) ? saved : null;
  });

  return (
    <AnswersProvider initial={draft?.answers}>
      <Journey resumed={draft !== null} />
    </AnswersProvider>
  );
}

function Journey({ resumed }: { resumed: boolean }) {
  const { answers, replace } = useAnswers();
  const mainRef = useRef<HTMLElement>(null);
  const [initialStep] = useState<StepId>(() => (resumed ? nextUnfinishedStep(answers) : FIRST_STEP));
  const { step, goTo, goBack } = useStepEngine(mainRef, initialStep);

  // The edit panel is not a step: it will open over the current step. Unused for now.
  const [editOpen] = useState(false);
  // Set while walking through a section from an Edit link on Check answers.
  const [editing, setEditing] = useState<EditSection | null>(null);
  const [notice, setNotice] = useState<Notice>(() => (resumed ? { kind: 'welcome', step: initialStep } : null));
  const shown = notice?.step === step ? notice.kind : null;

  // Save after every change of answers or step (nothing to save until something is answered).
  useEffect(() => {
    if (hasAnyAnswers(answers)) saveDraft({ step, answers });
  }, [answers, step]);

  const onSave = useCallback(() => {
    // Saves as is, unfinished or invalid fields included: no validation here.
    setNotice({ kind: saveDraft({ step, answers }) ? 'saved' : 'save-failed', step });
  }, [step, answers]);

  const onStartAgain = useCallback(() => {
    const fresh = resetDraft();
    replace(fresh.answers);
    setEditing(null);
    setNotice(null);
    goTo(fresh.step);
  }, [replace, goTo]);

  const onEdit = useCallback(
    (section: EditSection) => {
      setEditing(section);
      goTo(EDIT_SECTIONS[section][0]);
    },
    [goTo],
  );

  const next = continueFrom(step, editing);
  const onNext = next
    ? () => {
        // Back on Check answers, an Edit walk-through is finished.
        if (next === 'check') setEditing(null);
        goTo(next);
      }
    : null;
  const hasPrevious = previousStep(step) !== null;

  const banner =
    shown === 'welcome' ? (
      <Alert title="Welcome back">
        We saved your answers. You can carry on from step {resumeNumber(step)}.
      </Alert>
    ) : shown === 'saved' ? (
      <Alert variant="success" title="Your answers are saved">
        You can close this page any time. We will bring you back to step {resumeNumber(nextUnfinishedStep(answers))} in
        this browser.
      </Alert>
    ) : shown === 'save-failed' ? (
      <Alert variant="warning" title="We could not save your answers">
        Your browser is not letting this page save. Keep this page open to finish your quote.
      </Alert>
    ) : null;

  return (
    <>
      <Header mainId={MAIN_ID} onSave={onSave} />
      <PageLayout mainId={MAIN_ID} mainRef={mainRef} aside={<StepAside step={step} />}>
        <div data-edit-open={editOpen}>
          <StepView
            key={step}
            step={step}
            onBack={hasPrevious ? goBack : null}
            onNext={onNext}
            onEdit={onEdit}
            banner={banner}
            onStartAgain={shown === 'welcome' ? onStartAgain : null}
          />
        </div>
      </PageLayout>
    </>
  );
}
