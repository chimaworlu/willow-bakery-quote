import { facts, type IsoDate } from '../data/facts.ts';
import { createSwitch } from './demoSwitch.ts';

/**
 * Fake card payment for the demo checkout. It answers after about 3
 * seconds and never takes two payments for the same quote.
 */

export type Purchase = {
  policyRef: string;
  receiptNumber: string;
  quoteId: string;
  /** What was paid today: the first monthly payment. */
  amount: number;
  /** Last 4 digits of the card. The full card details are never kept. */
  last4: string;
  paidAt: IsoDate;
};

export type PaymentRequest = { quoteId: string; amount: number; last4: string };

export class PaymentError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PaymentError';
  }
}

export const PAYMENT_DELAY_MS = 3000;

/** "Fail the next payment": the next payment fails once, then the switch turns itself off. */
export const demoPaymentFailure = createSwitch();

const inFlight = new Map<string, Promise<Purchase>>();
const done = new Map<string, Purchase>();
let made = 0;

/** How many purchases this page has made. For tests. */
export function purchasesMade(): number {
  return made;
}

/** Puts back a purchase saved in a draft, so paying again for that quote returns it. */
export function rememberPurchase(purchase: Purchase): void {
  done.set(purchase.quoteId, purchase);
}

/** Forgets every payment (Reset demo, Start again, tests). */
export function forgetPayments(): void {
  inFlight.clear();
  done.clear();
  made = 0;
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Pays for a quote. Idempotent by quoteId: calls while one is running share
 * it, and after success the same purchase comes back at once. A failure is
 * not stored, so trying again makes one new payment.
 */
export function pay(request: PaymentRequest, delayMs = PAYMENT_DELAY_MS): Promise<Purchase> {
  const { quoteId } = request;
  const pending = inFlight.get(quoteId);
  if (pending) return pending;
  const paid = done.get(quoteId);
  if (paid) return Promise.resolve(paid);

  const payment = (async () => {
    await wait(delayMs);
    if (demoPaymentFailure.get()) {
      demoPaymentFailure.set(false);
      throw new PaymentError('The card was declined.');
    }
    const purchase: Purchase = {
      policyRef: facts.policyRef,
      receiptNumber: facts.receiptNumber,
      quoteId,
      amount: request.amount,
      last4: request.last4,
      paidAt: facts.today,
    };
    done.set(quoteId, purchase);
    made += 1;
    return purchase;
  })();

  inFlight.set(quoteId, payment);
  payment.then(
    () => inFlight.delete(quoteId),
    () => inFlight.delete(quoteId),
  );
  return payment;
}
