'use server'

import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { Polar } from '@polar-sh/sdk'
import { createClient } from '@/lib/supabase/server'
import { betaWindowOpen } from '@/lib/usage'
import {
  PAYWALL_ENABLED,
  FREE_POST_LIMIT,
  POLAR_SERVER,
  getProductId,
  type Plan,
  type BillingCycle,
  type AbCohort,
} from '@/lib/payments/client'

function polarClient(): Polar {
  const accessToken = process.env.POLAR_ACCESS_TOKEN
  if (!accessToken) throw new Error('POLAR_ACCESS_TOKEN is not set')
  return new Polar({ accessToken, server: POLAR_SERVER })
}

async function siteOrigin(): Promise<string> {
  if (process.env.NEXT_PUBLIC_APP_URL) return process.env.NEXT_PUBLIC_APP_URL
  const h = await headers()
  const proto = h.get('x-forwarded-proto') ?? 'https'
  const host = h.get('host') ?? 'app.draftedos.com'
  return `${proto}://${host}`
}

export type SubscriptionStatus = {
  status: 'free' | 'trialing' | 'active' | 'canceled' | 'past_due' | 'incomplete' | 'expired'
  plan: Plan
  billingCycle: BillingCycle | null
  abCohort: AbCohort | null
  isPaid: boolean
  isBeta: boolean
  betaActive: boolean
  betaExpired: boolean
  hasAccess: boolean
  isOverLimit: boolean
  postsGenerated: number
  trialEndsAt: string | null
  /** Days remaining in trial, null if not trialing */
  trialDaysRemaining: number | null
  currentPeriodEnd: string | null
  polarCustomerId: string | null
}

async function authed() {
  await cookies()
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  return { supabase, user }
}

export async function getSubscriptionStatus(): Promise<SubscriptionStatus | null> {
  const { supabase, user } = await authed()
  if (!user) return null

  const [{ data: sub }, { count }] = await Promise.all([
    supabase
      .from('subscriptions')
      .select(
        'status, plan, billing_cycle, ab_cohort, is_beta, trial_ends_at, current_period_end, polar_customer_id'
      )
      .eq('user_id', user.id)
      .maybeSingle(),
    supabase
      .from('posts')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id),
  ])

  const status = (sub?.status ?? 'free') as SubscriptionStatus['status']
  const plan = (sub?.plan ?? 'starter') as Plan
  const billingCycle = (sub?.billing_cycle ?? null) as BillingCycle | null
  const abCohort = (sub?.ab_cohort ?? null) as AbCohort | null
  const isBeta = sub?.is_beta ?? false
  const trialEndsAt = sub?.trial_ends_at ?? null
  const postsGenerated = count ?? 0

  const isPaid = status === 'active' || status === 'trialing'
  const betaActive = isBeta && betaWindowOpen()
  const betaExpired = isBeta && !betaActive && !isPaid
  const hasAccess = betaActive || isPaid

  const paywallEnabled = PAYWALL_ENABLED
  const isOverLimit = paywallEnabled && !hasAccess && postsGenerated >= FREE_POST_LIMIT

  let trialDaysRemaining: number | null = null
  if (status === 'trialing' && trialEndsAt) {
    const msLeft = new Date(trialEndsAt).getTime() - Date.now()
    trialDaysRemaining = Math.max(0, Math.ceil(msLeft / (1000 * 60 * 60 * 24)))
  }

  return {
    status,
    plan,
    billingCycle,
    abCohort,
    isPaid,
    isBeta,
    betaActive,
    betaExpired,
    hasAccess,
    isOverLimit,
    postsGenerated,
    trialEndsAt,
    trialDaysRemaining,
    currentPeriodEnd: sub?.current_period_end ?? null,
    polarCustomerId: sub?.polar_customer_id ?? null,
  }
}

export async function createCheckoutSession(
  plan: Plan = 'starter',
  cycle: BillingCycle = 'monthly',
  cohort?: AbCohort
) {
  const { supabase, user } = await authed()
  if (!user) redirect('/login')

  // Resolve cohort — fall back to the stored one, then default to 'b' (lower price)
  let resolvedCohort = cohort
  if (!resolvedCohort) {
    const { data: sub } = await supabase
      .from('subscriptions')
      .select('ab_cohort')
      .eq('user_id', user.id)
      .maybeSingle()
    resolvedCohort = (sub?.ab_cohort as AbCohort | null) ?? 'b'
  }

  const productId = getProductId(plan, cycle, resolvedCohort)
  if (!productId) {
    throw new Error(`Polar product not configured for ${plan}/${cycle}/${resolvedCohort}`)
  }

  const origin = await siteOrigin()
  const polar = polarClient()
  const checkout = await polar.checkouts.create({
    products: [productId],
    customerEmail: user.email ?? undefined,
    externalCustomerId: user.id,
    successUrl: `${origin}/dashboard?checkout=success`,
    metadata: { user_id: user.id },
  })

  redirect(checkout.url)
}

export async function createPortalSession() {
  const { supabase, user } = await authed()
  if (!user) redirect('/login')

  const { data: sub } = await supabase
    .from('subscriptions')
    .select('polar_customer_id')
    .eq('user_id', user.id)
    .maybeSingle()

  const customerId = sub?.polar_customer_id
  // No Polar customer yet (e.g. beta tester who never checked out) — send them
  // to pricing rather than a dead portal link.
  if (!customerId) redirect('/pricing')

  const polar = polarClient()
  const session = await polar.customerSessions.create({ customerId })
  redirect(session.customerPortalUrl)
}
