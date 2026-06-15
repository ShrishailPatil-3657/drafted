
export const PAYWALL_ENABLED = process.env.PAYWALL_ENABLED === 'true'
export const PAYMENTS_LIVE = process.env.NEXT_PUBLIC_PAYMENTS_LIVE === 'true'

export type Plan = 'starter' | 'pro'
export type BillingCycle = 'monthly' | '6month' | 'yearly'
export type AbCohort = 'a' | 'b'

// A/B price testing is PAUSED — at current volume a price split yields no signal
// and risks the landing price not matching what we charge. Everyone sees and pays
// this one cohort. The cohort dimension stays wired (products, columns) so real
// A/B testing can be switched back on later via first-touch cohort bucketing.
// To resume A/B: stop forcing ACTIVE_COHORT and bucket the visitor at first touch.
export const ACTIVE_COHORT: AbCohort = 'a'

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

// Polar API server — 'production' or 'sandbox'. Drives both the SDK and the
// base URL used for any raw API calls.
export const POLAR_SERVER: 'production' | 'sandbox' =
  process.env.POLAR_SERVER === 'sandbox' ? 'sandbox' : 'production'

export const POLAR_API_BASE =
  POLAR_SERVER === 'sandbox' ? 'https://sandbox-api.polar.sh' : 'https://api.polar.sh'

// Polar product IDs — one product per price point (Polar = one price per product).
// These are not secret; they're stable references created via the Polar API.
// Each carries metadata { plan, cycle, cohort } in Polar for cross-checking.
export const PRODUCTS: Record<Plan, Record<BillingCycle, Record<AbCohort, string>>> = {
  starter: {
    monthly: {
      a: 'b96e96ea-e101-4ece-840d-3b15832c2831', // $89
      b: '76b21eaf-7f19-4070-939c-1fff44e1ddd5', // $69
    },
    '6month': {
      a: '3a7518e7-d51b-4697-b65a-1aab43af9e8c', // $427 / 6mo
      b: '7816f125-66a3-4ee3-9733-7bfccd822821', // $330 / 6mo
    },
    yearly: {
      a: '069c7a76-3911-451d-8080-88d51db93b81', // $748 / yr
      b: '98175637-cf3b-4757-8052-d260346b1fa0', // $576 / yr
    },
  },
  pro: {
    monthly: {
      a: '1909fb27-c5e6-417c-b397-4d373053d2f2', // $149
      b: '7b5210c2-f1b7-4a6f-a7b3-4b7622bdc30e', // $129
    },
    '6month': {
      a: 'e8a32908-3a49-421e-87cb-6d0569288dea', // $714 / 6mo
      b: '96322e82-f8f5-4262-ba96-967018cbb50e', // $619 / 6mo
    },
    yearly: {
      a: 'ed57a90b-1950-4dc8-a291-a0a370f06e94', // $1248 / yr
      b: 'e1fd276b-904a-4d80-8d18-811aaeaf7a77', // $1080 / yr
    },
  },
}

export function getProductId(plan: Plan, cycle: BillingCycle, cohort: AbCohort): string {
  return PRODUCTS[plan][cycle][cohort]
}

// Reverse lookup: Polar product ID → { plan, cycle, cohort }. Built once so the
// webhook can resolve a subscription's plan/cycle straight from its product ID,
// independent of payload shape.
export type ProductMeta = { plan: Plan; cycle: BillingCycle; cohort: AbCohort }

const PRODUCT_LOOKUP: Record<string, ProductMeta> = (() => {
  const map: Record<string, ProductMeta> = {}
  for (const plan of Object.keys(PRODUCTS) as Plan[]) {
    for (const cycle of Object.keys(PRODUCTS[plan]) as BillingCycle[]) {
      for (const cohort of Object.keys(PRODUCTS[plan][cycle]) as AbCohort[]) {
        map[PRODUCTS[plan][cycle][cohort]] = { plan, cycle, cohort }
      }
    }
  }
  return map
})()

export function resolveProduct(productId: string): ProductMeta | null {
  return PRODUCT_LOOKUP[productId] ?? null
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
