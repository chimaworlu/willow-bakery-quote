/**
 * The journey, in order. One `step` state in App picks which view shows.
 * There is no router and the URL never changes.
 */

export type ActId = 1 | 2 | 3;

export const ACTS: Record<ActId, string> = {
  1: 'Get a price',
  2: 'Fix the mistake',
  3: 'Pay',
};

/** `title` is the step's short name, used in the browser tab (documentTitle). */
export const STEPS = [
  // Act 1: Get a price
  { id: 'activity', act: 1, title: 'Business activity' },
  { id: 'details', act: 1, title: 'Business details' },
  { id: 'cover', act: 1, title: 'Choose cover' },
  { id: 'questionnaire', act: 1, title: 'A few more questions' },
  { id: 'check', act: 1, title: 'Check your answers' },
  { id: 'generating', act: 1, title: 'Working out your quote' },
  // Act 2: Fix the mistake
  { id: 'quote', act: 2, title: 'Your quote' },
  { id: 'updating', act: 2, title: 'Updating your price' },
  { id: 'updated', act: 2, title: 'Your updated price' },
  // Act 3: Pay
  { id: 'review', act: 3, title: 'Review and accept' },
  { id: 'checkout', act: 3, title: 'Pay for your cover' },
  { id: 'processing', act: 3, title: 'Processing your payment' },
  { id: 'confirmation', act: 3, title: 'You are covered' },
] as const satisfies readonly { id: string; act: ActId; title: string }[];

export type Step = (typeof STEPS)[number];
export type StepId = Step['id'];

export const FIRST_STEP: StepId = STEPS[0].id;

export function isStepId(value: unknown): value is StepId {
  return STEPS.some((step) => step.id === value);
}

export function stepIndex(id: StepId): number {
  return STEPS.findIndex((step) => step.id === id);
}

export function getStep(id: StepId): Step {
  return STEPS[stepIndex(id)];
}

/** The site's name, as in index.html's <title>. */
export const APP_NAME = 'Willow Bakery cover quote';

/**
 * The browser tab title for a step, e.g. "Choose cover | Willow Bakery cover
 * quote". A problem state on the step (P5, P6, P7) names itself instead.
 */
export function documentTitle(id: StepId, problem?: string): string {
  return `${problem ?? getStep(id).title} | ${APP_NAME}`;
}

/** Tab names for the problem states that keep their step. */
export const PROBLEM_TITLES = {
  quoteFailed: 'We could not work out your quote',
  priceOutOfDate: 'Your price needs updating',
  paymentFailed: 'Payment failed',
} as const;

/** The step after `id`, or null on the last step. */
export function nextStep(id: StepId): StepId | null {
  return STEPS[stepIndex(id) + 1]?.id ?? null;
}

/** The step before `id`, or null on the first step. */
export function previousStep(id: StepId): StepId | null {
  const index = stepIndex(id);
  return index > 0 ? STEPS[index - 1].id : null;
}

/** The five parts of "Get a price", as the progress bar names them. */
export const PROGRESS_PARTS = [
  'About your business',
  'Business details',
  'Your cover',
  'A few questions',
  'Check your answers',
] as const;

const PROGRESS_BY_STEP: Partial<Record<StepId, number>> = {
  activity: 1,
  details: 2,
  cover: 3,
  questionnaire: 4,
  check: 5,
  generating: 5,
};

/** Steps that share a part but show their own name (design 6). */
const PROGRESS_NAME_BY_STEP: Partial<Record<StepId, string>> = { generating: 'Working out your quote' };

/**
 * Acts 2 and 3 share their own bar of 4 parts (designs 7 to 14): Your quote
 * (screens 7 to 10), Review and accept, Pay (12 and 13), Done.
 */
const ACT_2_PROGRESS: Partial<Record<StepId, { current: number; name: string }>> = {
  quote: { current: 1, name: 'Your quote' },
  updating: { current: 1, name: 'Updating your price' },
  updated: { current: 1, name: 'Your updated quote' },
  review: { current: 2, name: 'Review and accept' },
  checkout: { current: 3, name: 'Pay' },
  processing: { current: 3, name: 'Pay' },
  confirmation: { current: 4, name: 'Done' },
};
const ACT_2_PARTS = 4;

/** Progress bar position for a step, or null when the bar is not shown. */
export function progressFor(id: StepId): { current: number; total: number; name: string } | null {
  const act2 = ACT_2_PROGRESS[id];
  if (act2) return { ...act2, total: ACT_2_PARTS };
  const current = PROGRESS_BY_STEP[id];
  if (!current) return null;
  return { current, total: PROGRESS_PARTS.length, name: PROGRESS_NAME_BY_STEP[id] ?? PROGRESS_PARTS[current - 1] };
}

/**
 * The sections on Check answers and the steps each Edit link walks through.
 * Continue on the last step of a section returns straight to Check answers.
 */
export const EDIT_SECTIONS = {
  business: ['activity', 'details'],
  cover: ['cover'],
  questions: ['questionnaire'],
} as const satisfies Record<string, readonly StepId[]>;

export type EditSection = keyof typeof EDIT_SECTIONS;

/**
 * Where Continue goes from `step`: the next step, or, while editing a
 * section from Check answers, the next step in that section and then back
 * to Check answers.
 */
export function continueFrom(step: StepId, editing: EditSection | null): StepId | null {
  if (editing) {
    const steps: readonly StepId[] = EDIT_SECTIONS[editing];
    const index = steps.indexOf(step);
    if (index >= 0) return steps[index + 1] ?? 'check';
  }
  return nextStep(step);
}

/** False for steps shown in one centred column with no side panel (designs 6 and 9). */
export function hasAside(step: StepId): boolean {
  return step !== 'generating' && step !== 'updating';
}

/**
 * Loading steps (screens 6 and 9): a moment, not a place to go back to.
 * They are never put back in history when it is rebuilt after a reload.
 */
export const TRANSIENT_STEPS: ReadonlySet<StepId> = new Set<StepId>(['generating', 'updating', 'processing']);

/**
 * The step to show for `step`, so nobody can pay twice or pay unaccepted:
 * - with a purchase, review, checkout and payment show the confirmation;
 * - without one, the confirmation shows review (which explains what is missing);
 * - checkout and payment need an accepted quote, else review.
 */
export function guardStep(step: StepId, state: { purchased: boolean; accepted: boolean }): StepId {
  const paying = step === 'review' || step === 'checkout' || step === 'processing';
  if (state.purchased) return paying ? 'confirmation' : step;
  if (step === 'confirmation') return 'review';
  if ((step === 'checkout' || step === 'processing') && !state.accepted) return 'review';
  return step;
}
