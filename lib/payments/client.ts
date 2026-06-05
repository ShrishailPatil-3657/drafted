import 'server-only'

export const PAYWALL_ENABLED = process.env.PAYWALL_ENABLED === 'true'
export const FREE_POST_LIMIT = 10

export const PLANS = {
  starter: {
    name: 'Starter',
    variantId: process.env.LEMONSQUEEZY_VARIANT_ID ?? '',
    storeSlug: process.env.LEMONSQUEEZY_STORE_SLUG ?? '',
    price: 97,
    interval: 'month' as const,
    features: [
      'Unlimited LinkedIn posts',
      'AI voice profile — trained on your writing',
      'Async thought capture',
      'Scheduling & publishing',
      'Review queue',
    ],
  },
} as const

export function buildCheckoutUrl(email: string, userId: string): string {
  const { storeSlug, variantId } = PLANS.starter
  const base = `https://${storeSlug}.lemonsqueezy.com/buy/${variantId}`
  const params = new URLSearchParams({
    'checkout[email]': email,
    'checkout[custom][user_id]': userId,
  })
  return `${base}?${params.toString()}`
}
