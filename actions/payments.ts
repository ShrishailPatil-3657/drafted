'use server'

import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { betaWindowOpen } from '@/lib/usage'
import {
  PAYWALL_ENABLED,
  FREE_POST_LIMIT,
  buildCheckoutUrl,
  getVariantId,
  type Plan,
  type BillingCycle,
  type AbCohort,
} from '@/lib/payments/client'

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
  lemonsqueezyCustomerId: string | null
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
        'status, plan, billing_cycle, ab_cohort, is_beta, trial_ends_at, current_period_end, lemonsqueezy_customer_id'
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
    lemonsqueezyCustomerId: sub?.lemonsqueezy_customer_id ?? null,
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

  const variantId = getVariantId(plan, cycle, resolvedCohort)
  if (!variantId) {
    throw new Error(`Lemon Squeezy variant not configured for ${plan}/${cycle}/${resolvedCohort}`)
  }

  await headers()
  redirect(buildCheckoutUrl(variantId, user.email!, user.id))
}

export async function createPortalSession() {
  redirect('https://app.lemonsqueezy.com/my-orders')
}
