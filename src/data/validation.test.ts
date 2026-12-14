import { describe, expect, it } from 'vitest';
import { MESSAGES, isValidEmail, validateActivity, validateCovers, validateDetails } from './validation.ts';

describe('validators', () => {
  it('requires an activity', () => {
    expect(validateActivity({ activity: null })).toBe(MESSAGES.activity);
    expect(validateActivity({ activity: 'retail-bakery' })).toBeNull();
  });

  it('requires a business name, ignoring spaces', () => {
    expect(validateDetails({ businessName: '  ', contactEmail: 'alex@willowbakery.example' })).toEqual({
      businessName: MESSAGES.businessName,
    });
    expect(validateDetails({ businessName: 'Willow Bakery', contactEmail: 'alex@willowbakery.example' })).toEqual({});
  });

  it('requires a full email address', () => {
    expect(isValidEmail('alex@willowbakery.example')).toBe(true);
    expect(isValidEmail(' name@example.com ')).toBe(true);
    for (const bad of ['alex@willowbakery', 'alex', 'alex@', '@example.com', 'al ex@example.com', 'alex@example.']) {
      expect(isValidEmail(bad)).toBe(false);
    }
    // Both errors at once, as in P2.
    expect(validateDetails({ businessName: '', contactEmail: 'alex@willowbakery' })).toEqual({
      businessName: MESSAGES.businessName,
      contactEmail: MESSAGES.contactEmailFormat,
    });
    expect(validateDetails({ businessName: 'Willow Bakery', contactEmail: '' }).contactEmail).toBe(
      MESSAGES.contactEmailMissing,
    );
  });

  it('requires at least one cover', () => {
    expect(validateCovers({ covers: [] })).toBe(MESSAGES.covers);
    expect(validateCovers({ covers: ['business-equipment'] })).toBeNull();
    expect(validateCovers({ covers: ['public-liability', 'business-equipment'] })).toBeNull();
  });
});
