import { describe, expect, it } from 'vitest';
import {
  MESSAGES,
  digitsOnly,
  isValidEmail,
  validateActivity,
  validateCovers,
  validateDetails,
  validateTradingSince,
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
