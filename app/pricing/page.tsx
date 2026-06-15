import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { betaWindowOpen, BETA_ENDED_MESSAGE } from '@/lib/usage'
import { createCheckoutSession } from '@/actions/payments'
import { PricingPlans } from '@/components/drafted/pricing/pricing-plans'
import { PaywallTracker } from '@/components/drafted/pricing/paywall-tracker'
import { Button } from '@/components/ui/button'
import type { AbCohort, Plan, BillingCycle } from '@/lib/payments/client'

export const metadata = { title: 'Pricing — Drafted OS' }

// Notices shown when the access gate or onboarding sends a user here.
function noticeFor(subscription?: string, start?: string): string | null {
  if (subscription === 'required')
    return "You'll need an active plan to open your dashboard. Pick one below — 14-day free trial, cancel anytime."
  if (subscription === 'beta_ended') return BETA_ENDED_MESSAGE
  if (start === 'trial')
    return 'Your voice profile is ready. Start your 14-day free trial to open your dashboard.'
  return null
}

export default async function PricingPage({
  searchParams,
}: {
  searchParams: Promise<{ checkout?: string; subscription?: string; start?: string }>
}) {
  const { checkout, subscription, start } = await searchParams
  const notice = noticeFor(subscription, start)
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  let cohort: AbCohort = 'b' // default: show lower prices to logged-out visitors
  // Only treat *active* beta as beta — an expired beta tester must see the plans
  // so they can actually subscribe and keep their account.
  let betaActive = false

  if (user) {
    const { data: sub } = await supabase
      .from('subscriptions')
      .select('ab_cohort, is_beta')
      .eq('user_id', user.id)
      .maybeSingle()

    if (sub?.ab_cohort) cohort = sub.ab_cohort as AbCohort
    betaActive = (sub?.is_beta ?? false) && betaWindowOpen()
  }

  async function checkout_action(plan: Plan, cycle: BillingCycle) {
    'use server'
    await createCheckoutSession(plan, cycle, cohort)
  }

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col">
      <header className="border-b border-zinc-800 px-6 py-4 flex items-center justify-between">
        <Link href="/dashboard" className="font-display text-base font-semibold tracking-tight text-zinc-50">
          Drafted OS
        </Link>
        {user ? (
          <Link href="/dashboard">
            <Button variant="ghost" size="sm" className="text-zinc-400 hover:text-zinc-50">
              Back to app
            </Button>
          </Link>
        ) : (
          <Link href="/login">
            <Button variant="ghost" size="sm" className="text-zinc-400 hover:text-zinc-50">
              Sign in
            </Button>
          </Link>
        )}
      </header>

      <main className="flex-1 flex flex-col items-center justify-center px-6 py-24">
        {checkout === 'canceled' && (
          <p className="mb-8 text-sm text-zinc-400 text-center">
            Checkout canceled. Come back when you&apos;re ready.
          </p>
        )}

        {notice && (
          <p className="mb-8 text-sm text-zinc-300 text-center max-w-md">{notice}</p>
        )}

        {subscription && (
          <PaywallTracker reason={subscription} cohort={cohort} />
        )}

        <div className="text-center mb-16 max-w-xl">
          <p className="text-sm font-medium text-zinc-500 uppercase tracking-widest mb-4">Pricing</p>
          <h1 className="text-4xl font-semibold text-zinc-50 tracking-tight mb-4">
            Your voice. Your posts.
          </h1>
          <p className="text-zinc-400 text-lg">
            Published consistently — without spending hours writing.
          </p>
        </div>

        <PricingPlans
          cohort={cohort}
          isLoggedIn={!!user}
          isBeta={betaActive}
          onCheckout={checkout_action}
        />
      </main>
    </div>
  )
}
