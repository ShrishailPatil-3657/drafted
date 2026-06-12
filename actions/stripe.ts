'use server'

import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { FREE_POST_LIMIT, buildCheckoutUrl } from '@/lib/payments/client'

type SubscriptionStatus = {
  status: 'free' | 'trialing' | 'active' | 'canceled' | 'past_due' | 'incomplete'
  postsGenerated: number
  isPaid: boolean
  isOverLimit: boolean
  stripeCustomerId: string | null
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
      .select('status, stripe_customer_id')
      .eq('user_id', user.id)
      .maybeSingle(),
    supabase
      .from('posts')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id),
  ])

  const status = (sub?.status ?? 'free') as SubscriptionStatus['status']
  const postsGenerated = count ?? 0
  const isPaid = status === 'active' || status === 'trialing'

  // Paywall is off during beta — set PAYWALL_ENABLED=true in env to activate
  const paywallEnabled = process.env.PAYWALL_ENABLED === 'true'
  const isOverLimit = paywallEnabled && !isPaid && postsGenerated >= FREE_POST_LIMIT

  return {
    status,
    postsGenerated,
    isPaid,
    isOverLimit,
    stripeCustomerId: sub?.stripe_customer_id ?? null,
  }
}

export async function createCheckoutSession(_unused?: string) {
  const { supabase, user } = await authed()
  if (!user) redirect('/login')

  await headers() // required before redirect in server actions
  const checkoutUrl = buildCheckoutUrl(process.env.LEMONSQUEEZY_STARTER_MONTHLY_B ?? '', user.email!, user.id)
  redirect(checkoutUrl)
}

export async function createPortalSession() {
  // Lemon Squeezy doesn't have a self-service portal URL yet —
  // redirect to the subscription management page on their dashboard.
  // Replace with your actual LS customer portal URL if available.
  redirect('https://app.lemonsqueezy.com/my-orders')
}
