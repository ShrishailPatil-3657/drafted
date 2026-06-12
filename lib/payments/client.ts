
export const PAYWALL_ENABLED = process.env.PAYWALL_ENABLED === 'true'
export const PAYMENTS_LIVE = process.env.NEXT_PUBLIC_PAYMENTS_LIVE === 'true'

export type Plan = 'starter' | 'pro'
export type BillingCycle = 'monthly' | '6month' | 'yearly'
export type AbCohort = 'a' | 'b'

// Prices in USD/month displayed to user (not what LS charges — see BILLING_TOTALS)
export const PRICES: Record<Plan, Record<BillingCycle, Record<AbCohort, number>>> = {
  starter: {
    monthly: { a: 89, b: 69 },
    '6month': { a: 71, b: 55 },
    yearly:  { a: 62, b: 48 },
  },
  pro: {
    monthly: { a: 149, b: 129 },
    '6month': { a: 119, b: 103 },
    yearly:  { a: 104, b: 90 },
  },
}

// Total amounts billed per period (monthly = same as per-month price)
export const BILLING_TOTALS: Record<Plan, Record<BillingCycle, Record<AbCohort, number>>> = {
  starter: {
    monthly: { a: 89,  b: 69  },
    '6month': { a: 427, b: 330 },
    yearly:  { a: 748, b: 576 },
  },
  pro: {
    monthly: { a: 149,  b: 129  },
    '6month': { a: 714,  b: 619  },
    yearly:  { a: 1248, b: 1080 },
  },
}

export const SAVINGS_LABEL: Record<BillingCycle, string | null> = {
  monthly: null,
  '6month': 'Save 20%',
  yearly: 'Save 30%',
}

// Lemon Squeezy variant IDs — populate after creating variants in LS dashboard
export const VARIANTS: Record<Plan, Record<BillingCycle, Record<AbCohort, string>>> = {
  starter: {
    monthly: {
      a: process.env.LEMONSQUEEZY_STARTER_MONTHLY_A ?? '',
      b: process.env.LEMONSQUEEZY_STARTER_MONTHLY_B ?? '',
    },
    '6month': {
      a: process.env.LEMONSQUEEZY_STARTER_6MONTH_A ?? '',
      b: process.env.LEMONSQUEEZY_STARTER_6MONTH_B ?? '',
    },
    yearly: {
      a: process.env.LEMONSQUEEZY_STARTER_YEARLY_A ?? '',
      b: process.env.LEMONSQUEEZY_STARTER_YEARLY_B ?? '',
    },
  },
  pro: {
    monthly: {
      a: process.env.LEMONSQUEEZY_PRO_MONTHLY_A ?? '',
      b: process.env.LEMONSQUEEZY_PRO_MONTHLY_B ?? '',
    },
    '6month': {
      a: process.env.LEMONSQUEEZY_PRO_6MONTH_A ?? '',
      b: process.env.LEMONSQUEEZY_PRO_6MONTH_B ?? '',
    },
    yearly: {
      a: process.env.LEMONSQUEEZY_PRO_YEARLY_A ?? '',
      b: process.env.LEMONSQUEEZY_PRO_YEARLY_B ?? '',
    },
  },
}

export const STORE_SLUG = process.env.LEMONSQUEEZY_STORE_SLUG ?? ''

export function getVariantId(plan: Plan, cycle: BillingCycle, cohort: AbCohort): string {
  return VARIANTS[plan][cycle][cohort]
}

export function buildCheckoutUrl(
  variantId: string,
  email: string,
  userId: string
): string {
  const base = `https://${STORE_SLUG}.lemonsqueezy.com/buy/${variantId}`
  const params = new URLSearchParams({
    'checkout[email]': email,
    'checkout[custom][user_id]': userId,
  })
  return `${base}?${params.toString()}`
}

// Feature limits per plan (Infinity = unlimited)
export const PLAN_LIMITS: Record<Plan, { ideasPerMonth: number; variationsPerIdea: number; carouselsPerMonth: number }> = {
  starter: { ideasPerMonth: 10, variationsPerIdea: 3, carouselsPerMonth: 3 },
  pro:     { ideasPerMonth: Infinity, variationsPerIdea: Infinity, carouselsPerMonth: 30 },
}

export const PLAN_FEATURES: Record<Plan, string[]> = {
  starter: [
    '10 ideas per month',
    '3 post variations per idea',
    'AI voice profile — trained on your writing',
    'Scheduling & publishing',
    'Review queue',
    '3 carousel generations per month',
  ],
  pro: [
    'Unlimited ideas & post generations',
    'AI voice profile — improves with every post',
    'Scheduling & publishing',
    'Review queue',
    '30 carousel generations per month',
    'Deep analytics (coming soon)',
  ],
}

// Legacy — kept for any callers that haven't migrated yet
export const FREE_POST_LIMIT = 10
