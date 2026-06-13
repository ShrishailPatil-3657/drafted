import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createPortalSession, createCheckoutSession } from '@/actions/payments'
import { PLAN_LIMITS, PRICES, PAYMENTS_LIVE, type Plan, type BillingCycle, type AbCohort } from '@/lib/payments/client'
import { getMonthlyUsage } from '@/lib/usage'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { MicIcon, ArrowRightIcon } from 'lucide-react'
import Link from 'next/link'
import { PostFooterSection } from '@/components/drafted/settings/post-footer-section'

export const metadata = { title: 'Settings — Drafted OS' }

export default async function SettingsPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, avatar_url')
    .eq('id', user.id)
    .single()

  const { data: voiceData } = await supabase
    .from('voice_profiles')
    .select('post_footer')
    .eq('user_id', user.id)
    .maybeSingle()
  const postFooter = voiceData?.post_footer ?? ''

  const { data: sub } = await supabase
    .from('subscriptions')
    .select('status, plan, billing_cycle, ab_cohort, is_beta, trial_ends_at, current_period_end')
    .eq('user_id', user.id)
    .maybeSingle()

  const usage = await getMonthlyUsage(supabase, user.id, user.email)

  const status = (sub?.status ?? 'free') as string
  const rawPlan = sub?.plan
  const plan: Plan = rawPlan === 'pro' ? 'pro' : 'starter'
  const rawCycle = sub?.billing_cycle
  const billingCycle: BillingCycle =
    rawCycle === '6month' || rawCycle === 'yearly' ? rawCycle : 'monthly'
  const rawCohort = sub?.ab_cohort
  const cohort: AbCohort = rawCohort === 'a' ? 'a' : 'b'
  // Show beta UI only while beta is actually active. An expired beta tester
  // falls through to the free-plan view with an upgrade CTA (their flag is still
  // is_beta=true until they subscribe, but access has ended).
  const isBeta = usage.betaActive
  const trialEndsAt = sub?.trial_ends_at ?? null
  const currentPeriodEnd = sub?.current_period_end ?? null

  const isPaid = usage.isPaid
  const hasAccess = usage.hasAccess
  const ideasUsed = usage.ideasUsed
  const ideasLimit = usage.ideasLimit
  const planLimits = PLAN_LIMITS[plan]
  const monthlyPrice = PRICES[plan][billingCycle][cohort]
  const planLabel = plan === 'pro' ? 'Pro' : 'Starter'

  // Trial days remaining
  let trialDaysRemaining: number | null = null
  if (status === 'trialing' && trialEndsAt) {
    const msLeft = new Date(trialEndsAt).getTime() - Date.now()
    trialDaysRemaining = Math.max(0, Math.ceil(msLeft / (1000 * 60 * 60 * 24)))
  }

  const statusLabel: Record<string, string> = {
    free: 'Free',
    trialing: 'Trial',
    active: 'Active',
    canceled: 'Canceled',
    past_due: 'Past due',
    incomplete: 'Incomplete',
    expired: 'Expired',
  }

  const statusColor: Record<string, string> = {
    free: 'bg-muted text-muted-foreground',
    trialing: 'bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300',
    active: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300',
    canceled: 'bg-muted text-muted-foreground',
    past_due: 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300',
    incomplete: 'bg-muted text-muted-foreground',
    expired: 'bg-muted text-muted-foreground',
  }

  const ideasLeft = Math.max(0, ideasLimit - ideasUsed)

  function formatDate(iso: string) {
    return new Date(iso).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-12 space-y-10">
      <div>
        <h1 className="text-2xl font-semibold text-foreground tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground mt-1">Account and subscription</p>
      </div>

      {/* Account */}
      <section className="space-y-4">
        <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-widest">Account</h2>
        <div className="rounded-xl border border-border bg-card divide-y divide-border">
          <div className="px-5 py-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground mb-0.5">Name</p>
              <p className="text-sm text-foreground">{profile?.full_name ?? '—'}</p>
            </div>
          </div>
          <div className="px-5 py-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground mb-0.5">Email</p>
              <p className="text-sm text-foreground">{user.email}</p>
            </div>
          </div>
        </div>
      </section>

      <Separator />

      {/* Voice Profile */}
      <section className="space-y-4">
        <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-widest">Voice Profile</h2>
        <div className="rounded-xl border border-border bg-card p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center">
              <MicIcon className="h-4 w-4 text-muted-foreground" />
            </div>
            <div>
              <p className="text-sm font-medium text-foreground">Your voice profile</p>
              <p className="text-xs text-muted-foreground">The AI model of how you write and think</p>
            </div>
          </div>
          <Link href="/dashboard/voice">
            <Button variant="outline" size="sm" className="gap-1.5">
              View <ArrowRightIcon className="h-3.5 w-3.5" />
            </Button>
          </Link>
        </div>
      </section>

      <Separator />

      {/* Post Footer */}
      <PostFooterSection initialFooter={postFooter} />

      <Separator />

      {/* Subscription */}
      <section id="billing" className="space-y-4">
        <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-widest">Subscription</h2>
        <div className="rounded-xl border border-border bg-card divide-y divide-border">

          {/* Plan + status row */}
          <div className="px-5 py-4 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-foreground">
                {isBeta ? 'Beta access' : hasAccess ? `${planLabel} plan` : 'Free plan'}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {isBeta
                  ? 'Full access — no payment needed'
                  : hasAccess
                  ? planLimits.ideasPerMonth === Infinity
                    ? 'Unlimited ideas per month'
                    : `${planLimits.ideasPerMonth} ideas per month`
                  : `${ideasLeft} of ${ideasLimit} ideas left this month`}
              </p>
            </div>
            {isBeta ? (
              <Badge className="text-xs font-medium border-0 shrink-0 bg-violet-100 text-violet-700 dark:bg-violet-900/50 dark:text-violet-300">
                Beta
              </Badge>
            ) : (
              <Badge className={`text-xs font-medium border-0 shrink-0 ${statusColor[status]}`}>
                {statusLabel[status] ?? status}
              </Badge>
            )}
          </div>

          {/* Trial banner */}
          {status === 'trialing' && trialEndsAt && (
            <div className="px-5 py-4 bg-blue-950/30">
              <p className="text-sm text-blue-300">
                {trialDaysRemaining === 0
                  ? `Trial ends today — you'll be charged $${monthlyPrice} today.`
                  : `Trial ends in ${trialDaysRemaining} day${trialDaysRemaining === 1 ? '' : 's'} — you'll be charged $${monthlyPrice} on ${formatDate(trialEndsAt)}.`}
              </p>
            </div>
          )}

          {/* Renewal date — active paid */}
          {status === 'active' && currentPeriodEnd && (
            <div className="px-5 py-4">
              <p className="text-xs text-muted-foreground">
                Renews {formatDate(currentPeriodEnd)} · ${monthlyPrice}/mo
              </p>
            </div>
          )}

          {/* Usage — free plan: meter with limit */}
          {!hasAccess && !isBeta && (
            <div className="px-5 py-4 space-y-2">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>{ideasLeft} ideas remaining</span>
                <span>{ideasUsed} / {ideasLimit}</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-foreground transition-all"
                  style={{ width: `${Math.min(100, (ideasUsed / ideasLimit) * 100)}%` }}
                />
              </div>
              <p className="text-[11px] text-muted-foreground/50">Resets {usage.resetsOn}</p>
            </div>
          )}

          {/* Usage — beta + paid: activity count, no ceiling */}
          {(isBeta || hasAccess) && (
            <div className="px-5 py-4 flex items-center justify-between">
              <p className="text-xs text-muted-foreground">Ideas this month</p>
              <p className="text-xs font-medium text-foreground tabular-nums">{ideasUsed}</p>
            </div>
          )}

          {/* CTA */}
          {!isBeta && (
            <div className="px-5 py-4 space-y-2">
              {PAYMENTS_LIVE ? (
                <>
                  {hasAccess ? (
                    <form action={async () => { 'use server'; await createPortalSession() }}>
                      <Button type="submit" variant="outline" className="w-full">
                        Manage subscription
                      </Button>
                    </form>
                  ) : (
                    <Link href="/pricing">
                      <Button className="w-full bg-foreground text-background hover:bg-foreground/90 font-medium">
                        View plans
                      </Button>
                    </Link>
                  )}
                  {plan === 'starter' && hasAccess && (
                    <form action={async () => { 'use server'; await createCheckoutSession('pro', billingCycle, cohort) }}>
                      <Button type="submit" variant="outline" className="w-full">
                        Upgrade to Pro
                      </Button>
                    </form>
                  )}
                </>
              ) : (
                <p className="text-sm text-muted-foreground">Billing is setting up — check back soon.</p>
              )}
            </div>
          )}

        </div>
      </section>
    </div>
  )
}
