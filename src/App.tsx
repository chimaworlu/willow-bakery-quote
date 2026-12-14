import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert } from './components/Alert.tsx';
import { DemoControls } from './components/DemoControls.tsx';
import { Header } from './components/Header.tsx';
import { PageLayout } from './components/PageLayout.tsx';
import {
  EDIT_SECTIONS,
  FIRST_STEP,
  continueFrom,
  documentTitle,
  guardStep,
  PROBLEM_TITLES,
  hasAside,
  previousStep,
  progressFor,
  type EditSection,
  type StepId,
} from './data/steps.ts';
import { testCardDetails, type CardDetails } from './data/validation.ts';
import { useStepEngine } from './hooks/useStepEngine.ts';
import { demoPaymentFailure, forgetPayments, rememberPurchase, type Purchase } from './services/payment.ts';
import { demoFailure, demoUpdateFailure, forgetQuotes, rememberQuote, type Quote } from './services/pricing.ts';
import { AnswersProvider } from './state/AnswersProvider.tsx';
import { hasAnyAnswers, useAnswers } from './state/answers.ts';
import { resumeStep } from './state/resume.ts';
import { loadDraft, resetDraft, saveDraft, type Draft } from './state/storage.ts';
import { EditAnswersPanel } from './views/EditAnswersPanel.tsx';
import { ReplayInstructionsPanel } from './views/ReplayInstructionsPanel.tsx';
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
  if (step === 'checkout' || step === 'processing') return 'payment';
  if (step === 'confirmation') return 'your policy summary';
  return `step ${progressFor(step)?.current ?? 5}`;
}

export default function App() {
  // Read the saved draft once, before the first render.
  const [draft] = useState<Draft | null>(() => {
    const saved = loadDraft();
    if (!saved || !hasAnyAnswers(saved.answers)) return null;
    // Same answers after a reload reuse the saved quote instead of making another,
    // and a saved purchase is never paid for twice.
    if (saved.quote) rememberQuote(saved.quote);
    if (saved.purchase) rememberPurchase(saved.purchase);
    return saved;
  });

  return (
    <AnswersProvider
      initial={draft?.answers}
      initialQuote={draft?.quote}
      initialPreviousQuote={draft?.previousQuote}
      initialAcceptance={draft?.acceptance}
      initialPurchase={draft?.purchase}
    >
      <Journey resumed={draft !== null} savedStep={draft?.step ?? null} />
    </AnswersProvider>
  );
}

function Journey({ resumed, savedStep }: { resumed: boolean; savedStep: StepId | null }) {
  const { answers, reset, quote, setQuote, previousQuote, quoteFailed, acceptance, accepted, purchase, setPurchase } =
    useAnswers();
  const mainRef = useRef<HTMLElement>(null);
  const [initialStep] = useState<StepId>(() =>
    resumed ? resumeStep(answers, quote, previousQuote, acceptance, purchase, savedStep) : FIRST_STEP,
  );
  const { step, goTo, goBack } = useStepEngine(mainRef, initialStep);
  // What is shown: nobody pays twice, or pays for a quote they have not accepted.
  const view = guardStep(step, { purchased: purchase !== null, accepted });

  // The edit panel is not a step: it opens over the step it was opened on, and
  // is gone if that step changes (e.g. the browser Back button).
  const [editOpenOn, setEditOpenOn] = useState<StepId | null>(null);
  const editOpen = editOpenOn === view;
  // Set while walking through a section from an Edit link on Check answers.
  const [editing, setEditing] = useState<EditSection | null>(null);
  const [notice, setNotice] = useState<Notice>(() => (resumed ? { kind: 'welcome', step: initialStep } : null));
  const shown = notice?.step === view ? notice.kind : null;
  // Text for the page's polite live region (screens 6, 9 and 13).
  const [announcement, setAnnouncement] = useState('');
  // Card details live here only, in memory: they survive a failed payment and
  // Back, never a reload, and are never saved.
  const [cardDetails, setCardDetails] = useState<CardDetails>(testCardDetails);
  const [paymentFailed, setPaymentFailed] = useState(false);
  const [replayInstructionsOpen, setReplayInstructionsOpen] = useState(false);

  // The tab title names the step, so screen readers announce where you are.
  // P6 and P7 keep their step, so they name themselves; P5 does the same in GeneratingScreen.
  const problem =
    view === 'quote' && !quote && previousQuote
      ? PROBLEM_TITLES.priceOutOfDate
      : view === 'checkout' && paymentFailed
        ? PROBLEM_TITLES.paymentFailed
        : undefined;
  useEffect(() => {
    document.title = documentTitle(view, problem);
  }, [view, problem]);

  // Save after every change (nothing to save until something is answered). No card details.
  useEffect(() => {
    if (hasAnyAnswers(answers)) saveDraft({ step: view, answers, quote, previousQuote, acceptance, purchase });
  }, [answers, quote, previousQuote, acceptance, purchase, view]);

  const onSave = useCallback(() => {
    // Saves as is, unfinished or invalid fields included: no validation here.
    const saved = saveDraft({ step: view, answers, quote, previousQuote, acceptance, purchase });
    setNotice({ kind: saved ? 'saved' : 'save-failed', step: view });
  }, [view, answers, quote, previousQuote, acceptance, purchase]);

  const startOver = useCallback(() => {
    const fresh = resetDraft();
    forgetQuotes();
    forgetPayments();
    reset({ answers: fresh.answers, quote: null, previousQuote: null, acceptance: null, purchase: null });
    setCardDetails(testCardDetails());
    setPaymentFailed(false);
    setEditOpenOn(null);
    setEditing(null);
    setNotice(null);
    goTo(fresh.step);
  }, [reset, goTo]);

  const onResetDemo = useCallback(() => {
    demoFailure.set(false);
    demoUpdateFailure.set(false);
    demoPaymentFailure.set(false);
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

  // Step 13 takes the place of checkout in history, then is replaced in turn:
  // by the confirmation (so Back can never reach checkout again), or by
  // checkout with the error (P7).
  const onPay = useCallback(() => {
    setPaymentFailed(false);
    goTo('processing', { replace: true });
  }, [goTo]);

  const onPaid = useCallback(
    (paid: Purchase) => {
      setPurchase(paid);
      goTo('confirmation', { replace: true });
    },
    [setPurchase, goTo],
  );

  const onPayFailed = useCallback(() => {
    // The quote, the acceptance and the card details stay; no purchase.
    setPaymentFailed(true);
    goTo('checkout', { replace: true });
  }, [goTo]);

  const next = continueFrom(view, editing);
  const onNext = next
    ? () => {
        // Back on Check answers, an Edit walk-through is finished.
        if (next === 'check') setEditing(null);
        goTo(next);
      }
    : null;
  const hasPrevious = previousStep(view) !== null;

  const banner =
    shown === 'welcome' ? (
      <Alert title="Welcome back">
        We saved your answers. You can carry on from {resumeWhere(view)}.
      </Alert>
    ) : shown === 'saved' ? (
      <Alert variant="success" title="Your answers are saved">
        You can close this page any time. We will bring you back to{' '}
        {resumeWhere(resumeStep(answers, quote, previousQuote, acceptance, purchase, view))} in this browser.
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
        aside={hasAside(view) ? <StepAside step={view} onEditAnswers={() => setEditOpenOn(view)} /> : undefined}
      >
        <div data-edit-open={editOpen}>
          <StepView
            key={view}
            step={view}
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
            onEditAnswers={() => setEditOpenOn(view)}
            onUpdated={onUpdated}
            onUpdateFailed={onUpdateFailed}
            onContinueToPayment={() => {
              // A new visit to checkout: an earlier failure (P7) no longer applies.
              setPaymentFailed(false);
              goTo('checkout');
            }}
            cardDetails={cardDetails}
            onCardDetailsChange={setCardDetails}
            paymentFailed={paymentFailed}
            onPay={onPay}
            onPaid={onPaid}
            onPayFailed={onPayFailed}
            onStartOver={startOver}
          />
        </div>
      </PageLayout>
      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>
      <DemoControls onReset={onResetDemo} onOpenReplayInstructions={() => setReplayInstructionsOpen(true)} />
      {replayInstructionsOpen && <ReplayInstructionsPanel onClose={() => setReplayInstructionsOpen(false)} />}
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
