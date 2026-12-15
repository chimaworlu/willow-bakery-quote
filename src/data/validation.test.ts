import { describe, expect, it } from 'vitest';
import { formatDateLong, parseDateInput } from './dates.ts';
import {
  MESSAGES,
  digitsOnly,
  isValidEmail,
  parseWholePounds,
  validateActivity,
  validateCoverStart,
  validateCovers,
  validateDetails,
  validateEmployees,
  validateQuestions,
  validateTradingSince,
  validateTurnover,
} from './validation.ts';

const valid = { businessName: 'Willow Bakery', contactEmail: 'alex@willowbakery.example', tradingSince: '2023' };

describe('validators', () => {
  it('requires an activity', () => {
    expect(validateActivity({ activity: null })).toBe('Choose what your business does to continue');
    expect(validateActivity({ activity: 'retail-bakery' })).toBeNull();
  });

  it('requires a business name, ignoring spaces', () => {
    expect(validateDetails({ ...valid, businessName: '  ' })).toEqual({ businessName: 'Enter your business name' });
    expect(validateDetails(valid)).toEqual({});
  });

  it('requires a full email address', () => {
    expect(isValidEmail('alex@willowbakery.example')).toBe(true);
    expect(isValidEmail(' name@example.com ')).toBe(true);
    for (const bad of ['alex@willowbakery', 'alex', 'alex@', '@example.com', 'al ex@example.com', 'alex@example.']) {
      expect(isValidEmail(bad)).toBe(false);
    }
    expect(validateDetails({ ...valid, contactEmail: '' }).contactEmail).toBe('Enter your contact email');
    expect(validateDetails({ ...valid, contactEmail: 'alex@willowbakery' }).contactEmail).toBe(
      'Enter a full email address, like name@example.com',
    );
  });

  it('requires a 4-digit trading year from 1900 to the year of facts.today (2026)', () => {
    expect(validateTradingSince('')).toBe('Enter the year you started trading');
    expect(validateTradingSince('23')).toBe('Enter a 4-digit year, like 2024');
    expect(validateTradingSince('20a3')).toBe('Enter a 4-digit year, like 2024');
    expect(validateTradingSince('2027')).toBe('The year cannot be after 2026');
    expect(validateTradingSince('1899')).toBe('Enter a year from 1900');
    for (const ok of ['1900', '2023', '2026']) expect(validateTradingSince(ok)).toBeNull();
    expect(digitsOnly('2O2-3x45')).toBe('2234');
  });

  it('shows every details error at once, in page order', () => {
    expect(validateDetails({ businessName: '', contactEmail: 'alex@willowbakery', tradingSince: '' })).toEqual({
      businessName: MESSAGES.businessName,
      contactEmail: MESSAGES.contactEmailFormat,
      tradingSince: MESSAGES.tradingSinceMissing,
    });
  });

  it('requires at least one cover', () => {
    expect(validateCovers({ covers: [] })).toBe('Choose at least one cover');
    expect(validateCovers({ covers: ['business-equipment'] })).toBeNull();
    expect(validateCovers({ covers: ['public-liability', 'business-equipment'] })).toBeNull();
  });

  it('never shows "Error:" in the message itself (it is a hidden prefix)', () => {
    for (const message of Object.values(MESSAGES)) expect(message).not.toMatch(/^Error/);
  });
});

describe('screen 4 validators', () => {
  it('employees: 2 or 4, the two counts with an online price', () => {
    const cases: [string, string | null][] = [
      ['2', null],
      ['4', null],
      [' 4 ', null],
      ['1', "We can't give an online price for 1 employee. Online prices are available for 2 or 4 employees. Enter 2 or 4."],
      ['3', "We can't give an online price for 3 employees. Online prices are available for 2 or 4 employees. Enter 2 or 4."],
      ['5', "We can't give an online price for 5 employees. Online prices are available for 2 or 4 employees. Enter 2 or 4."],
      ['0', "We can't give an online price for 0 employees. Online prices are available for 2 or 4 employees. Enter 2 or 4."],
      ['2.5', 'Enter a whole number, like 4'],
      ['-1', 'Enter a whole number, like 4'],
      ['', 'Enter a whole number, like 4'],
      ['abc', 'Enter a whole number, like 4'],
    ];
    for (const [typed, expected] of cases) expect(validateEmployees(typed), `"${typed}"`).toBe(expected);
  });

  it('turnover: positive whole pounds, with an optional £ and commas', () => {
    expect(parseWholePounds('£180,000')).toBe(180000);
    expect(parseWholePounds('180000')).toBe(180000);
    expect(parseWholePounds(' £ 1,000 ')).toBe(1000);
    for (const bad of ['180,00', '£180.50', '1,80,000', 'lots', '-5']) expect(parseWholePounds(bad), bad).toBeNull();
    expect(validateTurnover('')).toBe('Enter your annual turnover');
    expect(validateTurnover('£180.50')).toBe('Enter an amount in whole pounds, like £180,000');
    expect(validateTurnover('£0')).toBe('Enter an amount more than £0');
    expect(validateTurnover('£180,000')).toBeNull();
  });

  it('cover start: a real date, not before facts.today (7 December 2026)', () => {
    expect(validateCoverStart('')).toBe('Enter the date you want cover to start');
    expect(validateCoverStart('31 June 2027')).toBe('Enter a real date, like 7 December 2026');
    expect(validateCoverStart('next week')).toBe('Enter a real date, like 7 December 2026');
    expect(validateCoverStart('6 December 2026')).toBe('Cover cannot start before 7 December 2026');
    for (const ok of ['7 December 2026', '7 dec 2026', '07/12/2026', '2026-12-07', '1 January 2027']) {
      expect(validateCoverStart(ok), ok).toBeNull();
    }
    expect(parseDateInput('7 December 2026')).toBe('2026-12-07');
    expect(formatDateLong('2026-12-07')).toBe('7 December 2026');
  });

  it('shows every screen 4 error at once, in page order', () => {
    expect(
      Object.keys(validateQuestions({ annualTurnoverText: '', employeesText: '5', previousClaims: null, coverStartText: '' })),
    ).toEqual(['annualTurnover', 'employees', 'previousClaims', 'coverStart']);
  });
});
