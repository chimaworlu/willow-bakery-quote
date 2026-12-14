import { describe, expect, it } from 'vitest';
import { APP_NAME, FIRST_STEP, PROBLEM_TITLES, STEPS, documentTitle, isStepId, nextStep, previousStep } from './steps.ts';

describe('steps', () => {
  it('has the 13 steps in order, across three acts', () => {
    expect(STEPS.map((step) => step.id)).toEqual([
      'activity',
      'details',
      'cover',
      'questionnaire',
      'check',
      'generating',
      'quote',
      'updating',
      'updated',
      'review',
      'checkout',
      'processing',
      'confirmation',
    ]);
    expect(STEPS.map((step) => step.act)).toEqual([1, 1, 1, 1, 1, 1, 2, 2, 2, 3, 3, 3, 3]);
    expect(STEPS.every((step) => step.title.length > 0)).toBe(true);
    expect(FIRST_STEP).toBe('activity');
  });

  it('goes forward and back one step at a time, stopping at the ends', () => {
    expect(nextStep('activity')).toBe('details');
    expect(nextStep('generating')).toBe('quote');
    expect(nextStep('confirmation')).toBeNull();

    expect(previousStep('details')).toBe('activity');
    expect(previousStep('quote')).toBe('generating');
    expect(previousStep('activity')).toBeNull();
  });

  it('only accepts known step ids (used to read history state)', () => {
    expect(isStepId('checkout')).toBe(true);
    expect(isStepId('edit')).toBe(false);
    expect(isStepId(undefined)).toBe(false);
  });
});

describe('document title', () => {
  it('names the step, then the site', () => {
    expect(documentTitle('cover')).toBe('Choose cover | Willow Bakery cover quote');
    expect(documentTitle('confirmation')).toBe(`You are covered | ${APP_NAME}`);
  });

  it('is different on every step', () => {
    const titles = STEPS.map((step) => documentTitle(step.id));
    expect(new Set(titles).size).toBe(STEPS.length);
    expect(titles.every((title) => title.endsWith(` | ${APP_NAME}`))).toBe(true);
  });

  it('names a problem state that keeps its step (P5, P6, P7)', () => {
    expect(documentTitle('checkout', PROBLEM_TITLES.paymentFailed)).toBe('Payment failed | Willow Bakery cover quote');
    expect(documentTitle('quote', PROBLEM_TITLES.priceOutOfDate)).toBe('Your price needs updating | Willow Bakery cover quote');
  });
});
