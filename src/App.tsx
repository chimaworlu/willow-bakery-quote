import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert } from './components/Alert.tsx';
import { DemoControls } from './components/DemoControls.tsx';
import { Header } from './components/Header.tsx';
import { PageLayout } from './components/PageLayout.tsx';
import {
  EDIT_SECTIONS,
  FIRST_STEP,
  continueFrom,
  hasAside,
  previousStep,
  progressFor,
  type EditSection,
  type StepId,
} from './data/steps.ts';
import { useStepEngine } from './hooks/useStepEngine.ts';
import { demoFailure, demoUpdateFailure, forgetQuotes, rememberQuote, type Quote } from './services/pricing.ts';
import { AnswersProvider } from './state/AnswersProvider.tsx';
import { hasAnyAnswers, useAnswers } from './state/answers.ts';
import { resumeStep } from './state/resume.ts';
import { loadDraft, resetDraft, saveDraft, type Draft } from './state/storage.ts';
import { EditAnswersPanel } from './views/EditAnswersPanel.tsx';
import { StepAside } from './views/StepAside.tsx';
import { StepView } from './views/StepView.tsx';

const MAIN_ID = 'main-content';

/** A notice belongs to the step it was shown on, so it goes away when the step changes. */
type Notice = { kind: 'welcome' | 'saved' | 'save-failed'; step: StepId } | null;

/** Where a draft reopens, in words: "step 3", "your quote", "your updated quote". */
function resumeWhere(step: StepId): string {
  if (step === 'quote') return 'your quote';
  if (step === 'updated') return 'your updated quote';
  if (step === 'review') return 'reviewing your quote';
  return `step ${progressFor(step)?.current ?? 5}`;
}

export default function App() {
  // Read the saved draft once, before the first render.
  const [draft] = useState<Draft | null>(() => {
    const saved = loadDraft();
    if (!saved || !hasAnyAnswers(saved.answers)) return null;
    // Same answers after a reload reuse the saved quote instead of making another.
    if (saved.quote) rememberQuote(saved.quote);
    return saved;
  });

  return (
    <AnswersProvider initial={draft?.answers} initialQuote={draft?.quote} initialPreviousQuote={draft?.previousQuote}
      initialAcceptance={draft?.acceptance}
    >
      <Journey resumed={draft !== null} />
    </AnswersProvider>
  );
}

function Journey({ resumed }: { resumed: boolean }) {
  const { answers, replace, quote, setQuote, previousQuote, quoteFailed, acceptance } = useAnswers();
  const mainRef = useRef<HTMLElement>(null);
  const [initialStep] = useState<StepId>(() => (resumed ? resumeStep(answers, quote, previousQuote, acceptance) : FIRST_STEP));
  const { step, goTo, goBack } = useStepEngine(mainRef, initialStep);

  // The edit panel is not a step: it opens over the step it was opened on, and
  // is gone if that step changes (e.g. the browser Back button).
  const [editOpenOn, setEditOpenOn] = useState<StepId | null>(null);
  const editOpen = editOpenOn === step;
  // Set while walking through a section from an Edit link on Check answers.
  const [editing, setEditing] = useState<EditSection | null>(null);
  const [notice, setNotice] = useState<Notice>(() => (resumed ? { kind: 'welcome', step: initialStep } : null));
  const shown = notice?.step === step ? notice.kind : null;
  // Text for the page's polite live region (screen 6 progress and result).
  const [announcement, setAnnouncement] = useState('');

  // Save after every change of answers, quote or step (nothing to save until something is answered).
  useEffect(() => {
    if (hasAnyAnswers(answers)) saveDraft({ step, answers, quote, previousQuote, acceptance });
  }, [answers, quote, previousQuote, acceptance, step]);

  const onSave = useCallback(() => {
    // Saves as is, unfinished or invalid fields included: no validation here.
    setNotice({ kind: saveDraft({ step, answers, quote, previousQuote, acceptance }) ? 'saved' : 'save-failed', step });
  }, [step, answers, quote, previousQuote, acceptance]);

  const startOver = useCallback(() => {
    const fresh = resetDraft();
    forgetQuotes();
    replace(fresh.answers);
    setQuote(fresh.quote);
    setEditOpenOn(null);
    setEditing(null);
    setNotice(null);
    goTo(fresh.step);
  }, [replace, setQuote, goTo]);

  const onResetDemo = useCallback(() => {
    demoFailure.set(false);
    demoUpdateFailure.set(false);
    startOver();
  }, [startOver]);

  const onEdit = useCallback(
    (section: EditSection) => {
      setEditing(section);
      goTo(EDIT_SECTIONS[section][0]);
    },
    [goTo],
  );

  const onUpdated = useCallback(
    (ready: Quote) => {
      setQuote(ready);
      // Replace "Updating your price" in history, as with screen 6.
      goTo('updated', { replace: true });
    },
    [setQuote, goTo],
  );

  const onUpdateFailed = useCallback(() => {
    // Keep the corrected answers and the previous quote; no current quote.
    quoteFailed();
    goTo('quote', { replace: true });
  }, [quoteFailed, goTo]);

  const onQuoteReady = useCallback(
    (ready: Quote) => {
      setQuote(ready);
      // Replace "Working out your quote" in history, so Back from the quote goes to Check answers.
      goTo('quote', { replace: true });
    },
    [setQuote, goTo],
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
        We saved your answers. You can carry on from {resumeWhere(step)}.
      </Alert>
    ) : shown === 'saved' ? (
      <Alert variant="success" title="Your answers are saved">
        You can close this page any time. We will bring you back to{' '}
        {resumeWhere(resumeStep(answers, quote, previousQuote, acceptance))} in this browser.
      </Alert>
    ) : shown === 'save-failed' ? (
      <Alert variant="warning" title="We could not save your answers">
        Your browser is not letting this page save. Keep this page open to finish your quote.
      </Alert>
    ) : null;

  return (
    <>
      <Header mainId={MAIN_ID} onSave={onSave} />
      <PageLayout
        mainId={MAIN_ID}
        mainRef={mainRef}
        aside={hasAside(step) ? <StepAside step={step} onEditAnswers={() => setEditOpenOn(step)} /> : undefined}
      >
        <div data-edit-open={editOpen}>
          <StepView
            key={step}
            step={step}
            onBack={hasPrevious ? goBack : null}
            onNext={onNext}
            onEdit={onEdit}
            banner={banner}
            onStartAgain={shown === 'welcome' ? startOver : null}
            onQuoteReady={onQuoteReady}
            onCheckAnswers={() => goTo('check')}
            announce={setAnnouncement}
            onReviewAndBuy={() => goTo('review')}
            onTryAgain={() => goTo('updating')}
            onEditAnswers={() => setEditOpenOn(step)}
            onUpdated={onUpdated}
            onUpdateFailed={onUpdateFailed}
            onContinueToPayment={() => goTo('checkout')}
          />
        </div>
      </PageLayout>
      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>
      <DemoControls onReset={onResetDemo} />
      {editOpen && (
        <EditAnswersPanel
          onClose={() => setEditOpenOn(null)}
          onSaved={(changed) => {
            setEditOpenOn(null);
            // A real change: the old quote is kept as previousQuote, and step 9 works out the new price.
            if (changed) goTo('updating');
          }}
        />
      )}
    </>
  );
}
