import { Segment } from './car-catalog';

export interface Plan {
  id: 'basic' | 'pro' | 'premium';
  name: string;
  tagline: string;
  recommended?: boolean;
  features: string[];
  /** Monthly price in rupees, by car type. */
  prices: Record<Segment, number>;
}

/**
 * SAMPLE PLANS AND PRICES: placeholders so the screen works today.
 * Replace the features and rates with your real services before launch.
 */
export const PLANS: Plan[] = [
  {
    id: 'basic',
    name: 'Basic',
    tagline: 'Regular exterior upkeep',
    features: [
      '4 exterior washes a month',
      'Foam wash and hand dry',
      'Tyre and wheel clean',
      'Glass and mirror clean',
    ],
    prices: { hatchback: 799, sedan: 899, suv: 999, premium: 1299 },
  },
  {
    id: 'pro',
    name: 'Pro',
    tagline: 'Exterior plus interior care',
    recommended: true,
    features: [
      '4 exterior washes a month',
      '2 interior vacuum and dashboard cleans',
      'Tyre shine and wheel clean',
      'Glass, mirror and door-jamb clean',
    ],
    prices: { hatchback: 1299, sedan: 1499, suv: 1699, premium: 2199 },
  },
  {
    id: 'premium',
    name: 'Premium',
    tagline: 'Complete care with paint protection',
    features: [
      '4 exterior washes a month',
      '2 deep interior cleans',
      'Monthly wax or sealant coat',
      'Tyre, wheel and glass care',
      'Priority booking slots',
    ],
    prices: { hatchback: 1999, sedan: 2299, suv: 2599, premium: 3299 },
  },
];

export const formatPrice = (amount: number): string =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
