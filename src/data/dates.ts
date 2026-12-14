import type { IsoDate } from './facts.ts';

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];

function toIso(year: number, month: number, day: number): IsoDate | null {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return null;
  if (year < 1000 || year > 9999 || month < 1 || month > 12 || day < 1) return null;
  // Reject 31 June, 29 February 2027 and so on.
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}` as IsoDate;
}

/**
 * Reads a typed date: "7 December 2026", "7 Dec 2026", "07/12/2026",
 * "7-12-2026" or "2026-12-07". Day comes before month (UK order).
 * Returns an ISO date, or null when it is not a real date.
 */
export function parseDateInput(text: string): IsoDate | null {
  const value = text.trim().toLowerCase().replace(/,/g, ' ').replace(/\s+/g, ' ');

  let match = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(value);
  if (match) return toIso(Number(match[1]), Number(match[2]), Number(match[3]));

  match = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(value);
  if (match) return toIso(Number(match[3]), Number(match[2]), Number(match[1]));

  match = /^(\d{1,2})(?:st|nd|rd|th)? ([a-z]+)\.? (\d{4})$/.exec(value);
  if (match && match[2].length >= 3) {
    const month = MONTHS.findIndex((name) => name.startsWith(match![2]));
    if (month >= 0) return toIso(Number(match[3]), month + 1, Number(match[1]));
  }
  return null;
}

/** "7 December 2026". */
export function formatDateLong(iso: IsoDate): string {
  const [year, month, day] = iso.split('-').map(Number);
  return `${day} ${MONTHS[month - 1][0].toUpperCase()}${MONTHS[month - 1].slice(1)} ${year}`;
}

/**
 * The last day of a year of cover: one year after the start, less one day.
 * 7 December 2026 gives 6 December 2027; 29 February 2028 gives 28 February 2029.
 */
export function coverEndDate(start: IsoDate): IsoDate {
  const [year, month, day] = start.split('-').map(Number);
  // Date.UTC rolls 29 February into 1 March in a non-leap year; the day before is then 28 February.
  const end = new Date(Date.UTC(year + 1, month - 1, day) - 24 * 60 * 60 * 1000);
  return `${end.getUTCFullYear()}-${String(end.getUTCMonth() + 1).padStart(2, '0')}-${String(end.getUTCDate()).padStart(2, '0')}` as IsoDate;
}
