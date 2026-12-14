import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { facts } from '../data/facts.ts';
import { guardStep } from '../data/steps.ts';
import {
  MESSAGES,
  cardDigits,
  formatCardNumber,
  testCardDetails,
  validateCard,
  validateExpiry,
} from '../data/validation.ts';
import { quoteKey, demoFailure, demoUpdateFailure, type Quote } from './pricing.ts';
import { PAYMENT_DELAY_MS, demoPaymentFailure, forgetPayments, pay, purchasesMade } from './payment.ts';
import type { Answers } from '../state/answers.ts';
import { isAccepted, type PriceState } from '../state/editAnswers.ts';
import { resumeStep } from '../state/resume.ts';
import { STORAGE_KEY, loadDraft, saveDraft, type DraftStorage } from '../state/storage.ts';

const answers: Answers = {
  activity: 'retail-bakery',
  businessName: 'Willow Bakery',
  businessAddress: '24 Willow Lane, Bristol, BS1 4QA',
  contactName: 'Alex Morgan',
  contactEmail: 'alex@willowbakery.example',
  tradingSince: '2023',
  covers: ['public-liability', 'business-equipment'],
  annualTurnoverText: '£180,000',
  annualTurnover: 180000,
  employeesText: '4',
  employees: 4,
  previousClaims: 'no',
  coverStartText: '7 December 2026',
  coverStart: '2026-12-07',
};

const quote: Quote = {
  id: 'QUOTE-FOUR',
  key: quoteKey(answers),
  employees: 4,
  monthlyPrice: 82,
  cover: {
    covers: ['public-liability', 'business-equipment'],
    publicLiabilityLimit: 1_000_000,
    equipmentCover: 15_000,
    equipmentExcess: 250,
    exclusions: ['Stock spoilage'],
    start: '2026-12-07',
  },
  createdAt: '2026-12-07T10:00:00.000Z',
};

const request = { quoteId: quote.id, amount: 82, last4: '4242' };
const accepted: PriceState = { answers, quote, previousQuote: null, acceptance: { quoteId: quote.id }, purchase: null };

function memoryStorage(initial: Record<string, string> = {}): DraftStorage & { data: Record<string, string> } {
  const data = { ...initial };
  return {
    data,
    getItem: (key) => data[key] ?? null,
    setItem: (key, value) => void (data[key] = value),
    removeItem: (key) => void delete data[key],
  };
}

/** Lets the fake 3 seconds pass and gives back the result without throwing. */
async function settle<T>(promise: Promise<T>) {
  const result = promise.then(
    (value) => ({ ok: true as const, value }),
    (error: unknown) => ({ ok: false as const, error }),
  );
  await vi.advanceTimersByTimeAsync(PAYMENT_DELAY_MS);
  return result;
}

beforeEach(() => {
  vi.useFakeTimers();
  forgetPayments();
  demoFailure.set(false);
  demoUpdateFailure.set(false);
  demoPaymentFailure.set(false);
});
afterEach(() => vi.useRealTimers());

describe('payment service', () => {
  it('two payments at the same time for one quote make one purchase', async () => {
    const first = pay(request);
    const second = pay(request);
    expect(second).toBe(first);
    const [a, b] = await Promise.all([settle(first), settle(second)]);
    expect(a.ok && b.ok && a.value === b.value).toBe(true);
    expect(purchasesMade()).toBe(1);
    if (a.ok) {
      expect(a.value).toEqual({
        policyRef: 'DEMO-WB-001',
        receiptNumber: facts.receiptNumber,
        quoteId: quote.id,
        amount: 82,
        last4: '4242',
        paidAt: facts.today,
      });
    }
    // After success the same purchase comes back, with no new payment.
    expect(await pay(request)).toBe(a.ok ? a.value : null);
    expect(purchasesMade()).toBe(1);
  });

  it('"Fail the next payment" fails once, switches itself off, and leaves the other switches alone', async () => {
    demoFailure.set(true);
    demoPaymentFailure.set(true);
    const failed = await settle(pay(request));
    expect(failed.ok).toBe(false);
    expect(demoPaymentFailure.get()).toBe(false);
    expect(demoFailure.get()).toBe(true);
    expect(demoUpdateFailure.get()).toBe(false);
    expect(purchasesMade()).toBe(0);
  });

  it('a failed payment keeps the quote and acceptance and makes no purchase; a retry pays exactly once', async () => {
    demoPaymentFailure.set(true);
    expect((await settle(pay(request))).ok).toBe(false);
    // Nothing in the state changes on failure, so the saved draft still has the accepted quote.
    const storage = memoryStorage();
    saveDraft({ step: 'checkout', ...accepted }, storage);
    const saved = loadDraft(storage)!;
    expect(saved.purchase).toBeNull();
    expect(isAccepted(saved.acceptance, saved.quote)).toBe(true);

    const retries = [pay(request), pay(request), pay(request)];
    const results = await Promise.all(retries.map(settle));
    expect(results.every((r) => r.ok)).toBe(true);
    expect(purchasesMade()).toBe(1);
  });
});

describe('card validation', () => {
  const valid = testCardDetails();

  it('is prefilled from facts.ts and valid as is', () => {
    expect(valid).toEqual({ cardNumber: '4242 4242 4242 4242', expiry: '12/30', cvc: '123', name: 'Alex Morgan' });
    expect(validateCard(valid)).toEqual({});
  });

  it('accepts only the test card, spaces ignored', () => {
    expect(validateCard({ ...valid, cardNumber: '4242424242424242' })).toEqual({});
    for (const other of ['4000 0000 0000 0002', '', '4242', 'abcd']) {
      expect(validateCard({ ...valid, cardNumber: other }).cardNumber).toBe(MESSAGES.cardNumber);
    }
    expect(MESSAGES.cardNumber).toBe('Use the test card shown above. This is a demo, so no other card is accepted.');
    expect(formatCardNumber('4242424242424242')).toBe('4242 4242 4242 4242');
    expect(formatCardNumber('42x2')).toBe('42x2');
    expect(cardDigits(' 4242 4242 ')).toBe('42424242');
  });

  it('expiry is MM/YY, a real month, not before facts.today (December 2026)', () => {
    expect(validateExpiry('12/26')).toBeNull();
    expect(validateExpiry('01/27')).toBeNull();
    expect(validateExpiry('11/26')).toBe(MESSAGES.expiryPast);
    expect(validateExpiry('13/30')).toBe(MESSAGES.expiryFormat);
    expect(validateExpiry('1230')).toBe(MESSAGES.expiryFormat);
    expect(validateExpiry('')).toBe(MESSAGES.expiryMissing);
  });

  it('CVC is 3 digits and the name is required; all errors at once', () => {
    expect(validateCard({ cardNumber: '1', expiry: 'x', cvc: '12', name: ' ' })).toEqual({
      cardNumber: MESSAGES.cardNumber,
      expiry: MESSAGES.expiryFormat,
      cvc: MESSAGES.cvc,
      name: MESSAGES.cardName,
    });
    expect(validateCard({ ...valid, cvc: '1234' }).cvc).toBe(MESSAGES.cvc);
    expect(validateCard({ ...valid, cvc: 'abc' }).cvc).toBe(MESSAGES.cvc);
  });
});

describe('purchase in the draft', () => {
  it('saves the purchase but never the card details', async () => {
    const purchase = await (async () => {
      const result = await settle(pay(request));
      if (!result.ok) throw new Error('expected a purchase');
      return result.value;
    })();
    const storage = memoryStorage();
    saveDraft({ step: 'confirmation', ...accepted, purchase }, storage);
    const json = storage.data[STORAGE_KEY];
    expect(json).not.toMatch(/4242 ?4242 ?4242 ?4242/);
    expect(json).not.toContain(facts.testCard.expiry);
    expect(json).not.toMatch(/cvc|cardNumber|expiry/i);
    expect(loadDraft(storage)?.purchase).toEqual(purchase);
  });

  it('a tampered purchase is ignored', () => {
    const good = { policyRef: facts.policyRef, receiptNumber: facts.receiptNumber, quoteId: quote.id, amount: 82, last4: '4242', paidAt: facts.today };
    for (const bad of [{ ...good, amount: 1 }, { ...good, quoteId: 'OTHER' }, { ...good, last4: '4242424242424242' }, 'paid']) {
      const storage = memoryStorage({
        [STORAGE_KEY]: JSON.stringify({ step: 'confirmation', ...accepted, purchase: bad }),
      });
      expect(loadDraft(storage)?.purchase).toBeNull();
    }
  });
});

describe('resume and guards', () => {
  const purchase = { policyRef: facts.policyRef, receiptNumber: facts.receiptNumber, quoteId: quote.id, amount: 82, last4: '4242', paidAt: facts.today };

  it('a purchase resumes at step 14', () => {
    expect(resumeStep(answers, quote, null, { quoteId: quote.id }, purchase, 'review')).toBe('confirmation');
  });

  it('a reload during checkout or payment opens checkout; otherwise review', () => {
    expect(resumeStep(answers, quote, null, { quoteId: quote.id }, null, 'processing')).toBe('checkout');
    expect(resumeStep(answers, quote, null, { quoteId: quote.id }, null, 'checkout')).toBe('checkout');
    expect(resumeStep(answers, quote, null, { quoteId: quote.id }, null, 'review')).toBe('review');
    // Not accepted: never checkout.
    expect(resumeStep(answers, quote, null, null, null, 'checkout')).toBe('quote');
  });

  it('with a purchase, steps 11 to 13 redirect to the confirmation', () => {
    const paid = { purchased: true, accepted: true };
    expect(guardStep('review', paid)).toBe('confirmation');
    expect(guardStep('checkout', paid)).toBe('confirmation');
    expect(guardStep('processing', paid)).toBe('confirmation');
    expect(guardStep('confirmation', paid)).toBe('confirmation');
    expect(guardStep('quote', paid)).toBe('quote');
  });

  it('without a purchase, checkout needs acceptance and the confirmation is not shown', () => {
    expect(guardStep('checkout', { purchased: false, accepted: false })).toBe('review');
    expect(guardStep('checkout', { purchased: false, accepted: true })).toBe('checkout');
    expect(guardStep('confirmation', { purchased: false, accepted: true })).toBe('review');
  });
});
