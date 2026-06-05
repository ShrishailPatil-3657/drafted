import 'server-only'
import Stripe from 'stripe'

const globalForStripe = globalThis as unknown as { stripe: Stripe }

export const stripe =
  globalForStripe.stripe ??
  new Stripe(process.env.STRIPE_SECRET_KEY!, { typescript: true })

if (process.env.NODE_ENV !== 'production') globalForStripe.stripe = stripe

export const STRIPE_FREE_POST_LIMIT = 10

export const PLANS = {
  starter: {
    name: 'Starter',
    priceId: process.env.STRIPE_PRICE_ID_MONTHLY ?? '',
    price: 97,
    interval: 'month' as const,
    features: [
      'Unlimited LinkedIn posts',
      'AI voice profile — trained on your writing',
      'Async thought capture',
      'Scheduling & publishing',
      'Review queue',
      'Analytics',
    ],
  },
} as const
