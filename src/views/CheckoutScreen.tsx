import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { Alert } from '../components/Alert.tsx';
import { BannerSlot } from '../components/BannerSlot.tsx';
import { Button } from '../components/Button.tsx';
import { Progress } from '../components/Progress.tsx';
import { TextField } from '../components/TextField.tsx';
import { formatGBP } from '../data/facts.ts';
import { progressFor } from '../data/steps.ts';
import { cardDigits, formatCardNumber, validateCard, type CardDetails, type CardField } from '../data/validation.ts';
import { pay, type Purchase } from '../services/payment.ts';
import { useAnswers } from '../state/answers.ts';

type CheckoutScreenProps = {
  /** checkout: the form (12, P7). processing: the same form locked while paying (13). */
  mode: 'checkout' | 'processing';
  /** Kept in memory by App (never saved), so they survive a failed payment and Back. */
  details: CardDetails;
  onDetailsChange: (details: CardDetails) => void;
  /** The last payment did not go through (P7). */
  failed: boolean;
  /** The form is valid: start paying (step 13). */
  onPay: () => void;
  onPaid: (purchase: Purchase) => void;
  onPayFailed: () => void;
  onBack: (() => void) | null;
  /** Says something through the page's polite live region. */
  announce: (message: string) => void;
  banner?: ReactNode;
};

/** Fields in page order; the first invalid one gets focus. */
const FIELD_IDS: Record<CardField, string> = {
  cardNumber: 'card-number',
  expiry: 'card-expiry',
  cvc: 'card-cvc',
  name: 'card-name',
};

/** Screens 12, 13 and P7 (designs 12, 13, P7, M12): the demo checkout. */
export function CheckoutScreen({
  mode,
  details,
  onDetailsChange,
  failed,
  onPay,
  onPaid,
  onPayFailed,
  onBack,
  announce,
  banner,
}: CheckoutScreenProps) {
  const { quote, accepted } = useAnswers();
  const [showErrors, setShowErrors] = useState(false);
  const submitting = useRef(false);
  const processing = mode === 'processing';
  const errors = showErrors ? validateCard(details) : {};
  const change = (patch: Partial<CardDetails>) => onDetailsChange({ ...details, ...patch });

  // Latest callbacks, so the payment below runs once without re-subscribing.
  const callbacks = useRef({ onPaid, onPayFailed, announce });
  useEffect(() => {
    callbacks.current = { onPaid, onPayFailed, announce };
  }, [onPaid, onPayFailed, announce]);

  // Step 13: pay once on arrival. pay() shares one payment per quote, so
  // StrictMode's double effects in dev still take one payment.
  useEffect(() => {
    if (!processing || !quote) return;
    let mounted = true;
    callbacks.current.announce('Processing your payment');
    pay({ quoteId: quote.id, amount: quote.monthlyPrice, last4: cardDigits(details.cardNumber).slice(-4) }).then(
      (purchase) => {
        if (!mounted) return;
        callbacks.current.announce('Payment received. You are covered.');
        callbacks.current.onPaid(purchase);
      },
      () => {
        if (!mounted) return;
        callbacks.current.announce('Your payment did not go through. Nothing was taken.');
        callbacks.current.onPayFailed();
      },
    );
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!quote || !accepted) return null; // guardStep sends these to review first

  const price = formatGBP(quote.monthlyPrice);

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    // Repeated clicks or Enter before the page moves on start nothing more.
    if (processing || submitting.current) return;
    const found = validateCard(details);
    const first = (Object.keys(FIELD_IDS) as CardField[]).find((field) => found[field]);
    if (first) {
      // Show every error, keep what was typed, focus the first problem.
      flushSync(() => setShowErrors(true));
      document.getElementById(FIELD_IDS[first])?.focus();
      return;
    }
    submitting.current = true;
    onPay();
  }

  return (
    <form noValidate onSubmit={onSubmit}>
      <Progress {...progressFor(mode)!} />
      <BannerSlot>{banner}</BannerSlot>
      <h1 tabIndex={-1} className="mt-xl text-h1 text-primary">
        Pay for your cover
      </h1>
      <p className="mt-sm text-body-lg text-secondary">Your first payment of {price} is due today.</p>

      {processing ? (
        <Alert title="Processing your payment" className="mt-xl">
          Please do not close this page or press pay again. This takes a few seconds.
        </Alert>
      ) : (
        failed && (
          <Alert variant="error" title="Your payment did not go through" className="mt-xl" focusTitle>
            Nothing was taken. Check your card details or try again. Your {price} quote is still saved.
          </Alert>
        )
      )}
      <Alert variant="warning" title="This is a demo checkout" className={processing || failed ? 'mt-lg' : 'mt-xl'}>
        Use the test card below. No real money is taken and no real policy is issued.
      </Alert>

      <div className="@container mt-xl flex flex-col gap-xl">
        <TextField
          id={FIELD_IDS.cardNumber}
          label="Card number (test card)"
          hint="This is a test number."
          inputMode="numeric"
          autoComplete="cc-number"
          disabled={processing}
          value={details.cardNumber}
          onChange={(event) => change({ cardNumber: event.target.value })}
          onBlur={() => change({ cardNumber: formatCardNumber(details.cardNumber) })}
          error={errors.cardNumber}
        />
        {/* Side by side, even on phone (M12); stacked only when large text leaves too little room. */}
        <div className="grid gap-xl @[18rem]:grid-cols-2 @[18rem]:gap-lg">
          <TextField
            id={FIELD_IDS.expiry}
            label="Expiry date"
            inputMode="numeric"
            autoComplete="cc-exp"
            placeholder="MM/YY"
            disabled={processing}
            value={details.expiry}
            onChange={(event) => change({ expiry: event.target.value })}
            error={errors.expiry}
            className="min-w-0"
          />
          <TextField
            id={FIELD_IDS.cvc}
            label="Security code"
            inputMode="numeric"
            autoComplete="cc-csc"
            disabled={processing}
            value={details.cvc}
            onChange={(event) => change({ cvc: event.target.value })}
            error={errors.cvc}
            className="min-w-0"
          />
        </div>
        <TextField
          id={FIELD_IDS.name}
          label="Name on card"
          autoComplete="cc-name"
          disabled={processing}
          value={details.name}
          onChange={(event) => change({ name: event.target.value })}
          error={errors.name}
        />
      </div>

      <div className="mt-xl flex flex-col gap-md sm:flex-row">
        <Button variant="secondary" disabled={processing || !onBack} onClick={onBack ?? undefined}>
          Back
        </Button>
        <Button type="submit" loading={processing}>
          {processing ? `Paying ${price}` : failed ? 'Try payment again' : `Pay ${price}`}
        </Button>
      </div>
    </form>
  );
}
