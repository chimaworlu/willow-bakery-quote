/**
 * Single source of truth for every fact shown in the journey.
 * Money is stored as whole pounds (numbers). Format it with formatGBP.
 * Dates are ISO strings (YYYY-MM-DD).
 */

export type IsoDate = `${number}-${number}-${number}`;

/** Employee numbers we can price. */
export type EmployeeCount = 2 | 3 | 4;

export type Facts = {
  today: IsoDate;
  business: {
    name: string;
    activity: string;
    premises: string;
    address: string;
    contact: { name: string; email: string };
    tradingSince: number;
    annualTurnover: number;
    employees: { initial: EmployeeCount; corrected: EmployeeCount };
    previousClaims: string;
  };
  cover: {
    types: readonly string[];
    publicLiabilityLimit: number;
    equipmentCover: number;
    equipmentExcess: number;
    exclusions: readonly string[];
    start: IsoDate;
    end: IsoDate;
  };
  /** Monthly price by number of employees. */
  monthlyPrice: Record<EmployeeCount, number>;
  policyRef: string;
  /** The demo receipt number, kept with the purchase. */
  receiptNumber: string;
  payment: {
    instalments: number;
    monthly: number;
    total: number;
    dueAtCheckout: number;
    extraFees: number;
  };
  testCard: {
    number: string;
    expiry: string;
    cvc: string;
    name: string;
  };
};

/**
 * Monthly price by number of employees. Only 2 (£65) and 4 (£82) come from
 * the brief. £73.50 for 3 is our own assumption: the midpoint of the two.
 */
const monthlyPrice: Facts['monthlyPrice'] = { 2: 65, 3: 73.5, 4: 82 };
const correctedEmployees: EmployeeCount = 4;
const instalments = 12;
const monthly = monthlyPrice[correctedEmployees];

export const facts: Facts = {
  today: '2026-12-07',
  business: {
    name: 'Willow Bakery',
    activity: 'Retail bakery selling bread, cakes and pastries',
    premises: 'One leased shop, equipment kept on site',
    address: '24 Willow Lane, Bristol, BS1 4QA',
    contact: { name: 'Alex Morgan', email: 'alex@willowbakery.example' },
    tradingSince: 2023,
    annualTurnover: 180_000,
    employees: { initial: 2, corrected: correctedEmployees },
    previousClaims: 'None',
  },
  cover: {
    types: ['Public liability', 'Business equipment'],
    publicLiabilityLimit: 1_000_000,
    equipmentCover: 15_000,
    equipmentExcess: 250,
    exclusions: ['Stock spoilage'],
    start: '2026-12-07',
    end: '2027-12-06',
  },
  monthlyPrice,
  policyRef: 'DEMO-WB-001',
  receiptNumber: 'DEMO-RCPT-001',
  payment: {
    instalments,
    monthly,
    total: instalments * monthly,
    dueAtCheckout: monthly,
    extraFees: 0,
  },
  testCard: {
    number: '4242 4242 4242 4242',
    expiry: '12/30',
    cvc: '123',
    name: 'Alex Morgan',
  },
};

const gbpWhole = new Intl.NumberFormat('en-GB', {
  style: 'currency',
  currency: 'GBP',
  maximumFractionDigits: 0,
});

const gbpPence = new Intl.NumberFormat('en-GB', {
  style: 'currency',
  currency: 'GBP',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** £82, £1,000,000; pence only when there are some: £12.50. */
export function formatGBP(amount: number): string {
  return Number.isInteger(amount) ? gbpWhole.format(amount) : gbpPence.format(amount);
}
