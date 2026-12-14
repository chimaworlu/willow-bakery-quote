import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { facts } from '../data/facts.ts';
import type { Purchase } from '../services/payment.ts';
import { quoteKey, type Quote } from '../services/pricing.ts';
import type { Answers } from '../state/answers.ts';
import { AnswersProvider } from '../state/AnswersProvider.tsx';
import { ConfirmationScreen } from './ConfirmationScreen.tsx';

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

const purchase: Purchase = {
  policyRef: facts.policyRef,
  receiptNumber: facts.receiptNumber,
  quoteId: quote.id,
  amount: 82,
  last4: '4242',
  paidAt: facts.today,
};

/** The receipt card's rows as "label: value". */
function receiptRows(): string[] {
  const html = renderToStaticMarkup(
    <AnswersProvider initial={answers} initialQuote={quote} initialAcceptance={{ quoteId: quote.id }} initialPurchase={purchase}>
      <ConfirmationScreen onStartAgain={() => {}} />
    </AnswersProvider>,
  );
  const receipt = html.slice(html.indexOf('Payment receipt'));
  return [...receipt.matchAll(/<dt[^>]*>(.*?)<\/dt><dd[^>]*>(.*?)<\/dd>/g)].map(([, label, value]) => `${label}: ${value}`);
}

describe('confirmation receipt', () => {
  it('shows the receipt number from the saved purchase, in the same row style as the others', () => {
    expect(receiptRows()).toEqual([
      'Paid today: £82',
      'Payment date: 7 December 2026',
      'Receipt number: DEMO-RCPT-001',
      'Payment method: Test card ending 4242',
      'Remaining: 11 monthly payments of £82',
    ]);
  });
});
