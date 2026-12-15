import type { ReactNode } from 'react';
import { Drawer } from '../components/Drawer.tsx';
import { formatDateLong } from '../data/dates.ts';
import { facts, formatGBP } from '../data/facts.ts';

type ReplayInstructionsPanelProps = {
  onClose: () => void;
};

const { business, cover, monthlyPrice, testCard } = facts;
const { initial, corrected } = business.employees;

/** The details to enter, all from facts.ts. */
const DETAILS = [
  { label: 'Business name', value: business.name },
  { label: 'Activity', value: business.activity },
  { label: 'Premises', value: business.premises },
  { label: 'Address', value: business.address },
  { label: 'Contact', value: `${business.contact.name}, ${business.contact.email}` },
  { label: 'Trading since', value: String(business.tradingSince) },
  { label: 'Turnover', value: formatGBP(business.annualTurnover) },
  { label: 'Employees', value: `${initial} at first, then corrected to ${corrected}` },
  { label: 'Previous claims', value: business.previousClaims },
  { label: 'Covers', value: cover.types.map((type, i) => (i === 0 ? type : type.toLowerCase())).join(' and ') },
  { label: 'Equipment cover', value: formatGBP(cover.equipmentCover) },
  { label: 'Cover start date', value: formatDateLong(cover.start) },
];

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-xl">
      <h3 className="text-h3 text-primary">{title}</h3>
      <div className="mt-sm text-body text-secondary">{children}</div>
    </section>
  );
}

function List({ children }: { children: ReactNode }) {
  return <ul className="mt-sm flex list-disc flex-col gap-xs pl-xl">{children}</ul>;
}

/** Footer "Replay instructions": how to walk through the prototype, in the shared Drawer. */
export function ReplayInstructionsPanel({ onClose }: ReplayInstructionsPanelProps) {
  return (
    <Drawer title="Replay instructions" onClose={onClose}>
      <Section title="What this is">
        <p>
          A prototype of the {business.name} quote-to-purchase journey, from the first question to the purchase
          confirmation. Rating and payment are simulated. The date in the story is {formatDateLong(facts.today)}.
        </p>
      </Section>

      <Section title="The story to follow">
        <p>
          {business.contact.name} enters {initial} employees and gets {formatGBP(monthlyPrice[initial])} a month, then
          notices the mistake, corrects it to {corrected} employees and gets {formatGBP(monthlyPrice[corrected])} a
          month, accepts and pays.
        </p>
      </Section>

      <Section title="Details to enter">
        <dl className="mt-sm flex flex-col gap-sm">
          {DETAILS.map((row) => (
            <div key={row.label}>
              <dt className="text-small-strong text-primary">{row.label}</dt>
              <dd className="wrap-anywhere">{row.value}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section title="How to reset">
        <p>Open Demo controls and press Reset demo, or use Start a new quote.</p>
      </Section>

      <Section title="Test payment details">
        <p>
          Card {testCard.number}, expiry {testCard.expiry}, CVC {testCard.cvc}, name {testCard.name}. The checkout is
          prefilled with them. No real money is taken.
        </p>
      </Section>

      <Section title="How to trigger each failure">
        <p>Open Demo controls first.</p>
        <List>
          <li>Quote fails: switch on "Fail the next quote", then press Get my quote.</li>
          <li>
            New price fails: switch on "Fail the next price update", then change employees from {initial} to{' '}
            {corrected} in Edit answers and save.
          </li>
          <li>Payment fails: switch on "Fail the next payment", then press Pay.</li>
        </List>
        <p className="mt-sm">Each switch fails once and turns itself off, then Try again works.</p>
      </Section>

      <Section title="Other things to try">
        <List>
          <li>Leave a field empty or type a bad value to see inline errors.</li>
          <li>Press Save and finish later, close the tab and reopen it in the same browser to resume.</li>
          <li>Use the browser Back button.</li>
          <li>Cancel the edit panel and see nothing change.</li>
          <li>Edit after accepting to see the acceptance cleared.</li>
        </List>
      </Section>

      <Section title="Assumptions">
        <p>
          The brief gives prices for {initial} and {corrected} employees only, so the app quotes only those two. Any
          other number shows a message with the next step. Answers are saved in this browser only, with no sign-in.
        </p>
      </Section>

      <Section title="What I noticed">
        <List>
          <li>
            The mistake is the main moment. The customer enters {initial} employees, then corrects it to {corrected}, so
            the price changes after they already trusted it. I spent the most care on that moment, with both prices side
            by side and a plain reason.
          </li>
          <li>
            Failures matter as much as the happy path. Every wait and every failure keeps the customer's answers and
            says what happens next.
          </li>
          <li>
            The brief gives prices for {initial} and {corrected} employees only, so the app quotes only those. For any
            other headcount it says no online price is available and tells the customer to enter {initial} or{' '}
            {corrected}.
          </li>
        </List>
      </Section>

      <Section title="What I would improve next">
        <List>
          <li>
            Show the new price inside the edit panel as the customer types, so they never leave the panel. This needs a
            pricing service that answers instantly.
          </li>
          <li>Let a customer resume on another device with an emailed link. Saving is in this browser only today.</li>
          <li>
            Replace the simulated rating and payment with real services, and add a way to quote other headcounts, such
            as a manual quote request.
          </li>
        </List>
      </Section>
    </Drawer>
  );
}
