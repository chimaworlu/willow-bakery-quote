import type { Quote } from '../services/pricing.ts';
import { facts, formatGBP } from './facts.ts';

/**
 * Words built from real quotes, never hardcoded numbers: the cover in plain
 * words (screens 7 and 10), why a price changed (screen 10), and why a
 * price is out of date (P6).
 */

export type Row = { label: string; value: string };

/** "What is covered" rows, only for the cover chosen. */
export function coverRows(cover: Quote['cover']): Row[] {
  return [
    cover.publicLiabilityLimit !== null && {
      label: 'Public liability',
      value: `Up to ${formatGBP(cover.publicLiabilityLimit)}`,
    },
    cover.equipmentCover !== null && { label: 'Business equipment', value: `${formatGBP(cover.equipmentCover)} of cover` },
    cover.equipmentExcess !== null && {
      label: 'Equipment excess',
      value: `${formatGBP(cover.equipmentExcess)} per equipment claim`,
    },
    cover.exclusions.length > 0 && { label: 'Not covered', value: cover.exclusions.join(', ') },
  ].filter((row): row is Row => Boolean(row));
}

/** Same cover chosen, same limits, excess and exclusions. The start date is not a cover limit. */
export function sameCover(a: Quote['cover'], b: Quote['cover']): boolean {
  const sorted = (list: readonly string[]) => [...list].sort().join('|');
  return (
    sorted(a.covers) === sorted(b.covers) &&
    a.publicLiabilityLimit === b.publicLiabilityLimit &&
    a.equipmentCover === b.equipmentCover &&
    a.equipmentExcess === b.equipmentExcess &&
    sorted(a.exclusions) === sorted(b.exclusions)
  );
}

const employeesText = (count: number) => `${count} ${count === 1 ? 'employee' : 'employees'}`;

export type PriceChange = {
  direction: 'up' | 'down' | 'same';
  /** Always positive: how much more or less a month. */
  difference: number;
  coverSame: boolean;
  /** The info box title on screen 10. */
  title: string;
  /** "It is £17 a month more because you now have 4 employees, not 2. Your cover has not changed." */
  explanation: string;
};

/** How the new quote differs from the one before the edit. */
export function priceChange(previous: Quote, current: Quote): PriceChange {
  const delta = Math.round((current.monthlyPrice - previous.monthlyPrice) * 100) / 100;
  const direction = delta > 0 ? 'up' : delta < 0 ? 'down' : 'same';
  const difference = Math.abs(delta);
  const coverSame = sameCover(previous.cover, current.cover);
  const because =
    previous.employees !== current.employees
      ? `because you now have ${employeesText(current.employees)}, not ${previous.employees}`
      : 'because your answers changed';
  const price =
    direction === 'same'
      ? `Your price has not changed. It is still ${formatGBP(current.monthlyPrice)} a month.`
      : `It is ${formatGBP(difference)} a month ${direction === 'up' ? 'more' : 'less'} ${because}.`;
  return {
    direction,
    difference,
    coverSame,
    title:
      direction === 'up' ? 'Why did my price go up?' : direction === 'down' ? 'Why did my price go down?' : 'Your price is the same',
    explanation: `${price} ${coverSame ? 'Your cover has not changed.' : 'Your cover has changed.'}`,
  };
}

/** P6: "This price is for 2 employees. You now have 4." */
export function outOfDateText(previous: Quote, employeesNow: number | null): string {
  if (employeesNow !== null && employeesNow !== previous.employees) {
    return `This price is for ${employeesText(previous.employees)}. You now have ${employeesNow}.`;
  }
  return 'This price is for your answers before your last change.';
}

export type PaymentSchedule = {
  /** How many monthly payments (facts.ts): 12. */
  instalments: number;
  monthly: number;
  /** instalments x monthly, to the penny. */
  total: number;
  /** The first payment, taken at checkout. */
  dueToday: number;
  /** Payments after the first: 11. */
  remaining: number;
  extraFees: number;
};

/** Equal monthly payments of the quote's price, the first due at checkout (screen 11). */
export function paymentSchedule(monthly: number): PaymentSchedule {
  const { instalments, extraFees } = facts.payment;
  return {
    instalments,
    monthly,
    total: Math.round(instalments * monthly * 100) / 100,
    dueToday: monthly,
    remaining: instalments - 1,
    extraFees,
  };
}
