import { facts, formatGBP } from './facts.ts';

/** Answers to "What does your business do?", wording from the design. */
export const ACTIVITY_OPTIONS = [
  { id: 'retail-bakery', label: 'Retail bakery', description: 'Selling bread, cakes and pastries to customers in a shop.' },
  { id: 'cafe', label: 'Café or coffee shop', description: 'Serving drinks and food to customers on site.' },
  { id: 'restaurant', label: 'Restaurant or takeaway', description: 'Preparing meals to eat in or take away.' },
  { id: 'food-producer', label: 'Food producer or wholesaler', description: 'Making food to sell to other businesses.' },
  { id: 'other', label: 'Something else', description: 'Another type of business.' },
] as const;

export type ActivityId = (typeof ACTIVITY_OPTIONS)[number]['id'];

export function activityLabel(id: ActivityId): string {
  return ACTIVITY_OPTIONS.find((option) => option.id === id)?.label ?? '';
}

const { publicLiabilityLimit, equipmentCover, equipmentExcess, exclusions } = facts.cover;

/** The two covers on "What do you want to cover?". Numbers come from facts.ts. */
export const COVER_OPTIONS = [
  {
    id: 'public-liability',
    label: 'Public liability',
    description: 'Pays if a customer or visitor is hurt, or their property is damaged, because of your business.',
    facts: [
      { label: 'Limit', value: `Up to ${formatGBP(publicLiabilityLimit)}` },
      { label: 'Pays for', value: 'Injury and damage claims' },
    ],
  },
  {
    id: 'business-equipment',
    label: 'Business equipment',
    description: 'Helps pay to repair or replace your equipment, like ovens and mixers, if it is damaged.',
    facts: [
      { label: 'Cover', value: formatGBP(equipmentCover) },
      { label: 'Excess', value: `${formatGBP(equipmentExcess)} per equipment claim` },
      { label: 'Not covered', value: exclusions.join(', ') },
    ],
  },
] as const;

/** Answers to "Have you made any business insurance claims before?" (design 4). */
export const CLAIMS_OPTIONS = [
  { id: 'no', label: 'No', description: 'I have not made any claims.' },
  { id: 'yes', label: 'Yes', description: 'I have made a claim before.' },
] as const;

export type ClaimsId = (typeof CLAIMS_OPTIONS)[number]['id'];

/** Previous claims in a few words, as the quote side panel and edit panel show them. */
export const CLAIMS_SHORT: Record<ClaimsId, string> = { no: 'None', yes: 'Yes, I have made a claim' };

export type CoverId = (typeof COVER_OPTIONS)[number]['id'];

/** "Public liability and business equipment", "Public liability", ... in the order shown. */
export function coverSummary(covers: readonly CoverId[]): string {
  const labels = COVER_OPTIONS.filter((option) => covers.includes(option.id)).map((option) => option.label);
  if (labels.length === 0) return '';
  const [first, ...rest] = labels;
  return [first, ...rest.map((label) => label.toLowerCase())].join(' and ');
}
