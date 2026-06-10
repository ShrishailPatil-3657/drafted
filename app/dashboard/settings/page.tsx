import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createPortalSession, createCheckoutSession } from '@/actions/stripe'
import { PLANS } from '@/lib/payments/client'
import { getMonthlyUsage } from '@/lib/usage'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { CheckIcon, MicIcon, ArrowRightIcon } from 'lucide-react'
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

  const usage = await getMonthlyUsage(supabase, user.id)
  const plan = PLANS.starter

  const statusLabel: Record<string, string> = {
    free: 'Free',
    trialing: 'Trial',
    active: 'Active',
    canceled: 'Canceled',
    past_due: 'Past due',
    incomplete: 'Incomplete',
  }

  const statusColor: Record<string, string> = {
    free: 'bg-muted text-muted-foreground',
    trialing: 'bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300',
    active: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300',
    canceled: 'bg-muted text-muted-foreground',
    past_due: 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300',
    incomplete: 'bg-muted text-muted-foreground',
  }

  const isPaid = usage.isPaid
  const ideasUsed = usage.ideasUsed
  const ideasLimit = usage.ideasLimit
  const ideasLeft = Math.max(0, ideasLimit - ideasUsed)
  const status = isPaid ? 'active' : 'free'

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
      <section className="space-y-4">
        <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-widest">Subscription</h2>
        <div className="rounded-xl border border-border bg-card divide-y divide-border">

          {/* Plan + status row */}
          <div className="px-5 py-4 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-foreground">
                {isPaid ? plan.name : 'Free plan'}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {isPaid ? 'Unlimited ideas per month' : `${ideasLeft} of ${ideasLimit} ideas left this month`}
              </p>
            </div>
            <Badge className={`text-xs font-medium border-0 shrink-0 ${statusColor[status]}`}>
              {statusLabel[status]}
            </Badge>
          </div>

          {/* Usage meter — only shown on free plan */}
          {!isPaid && (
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

          {/* Features list — paid only */}
          {isPaid && (
            <div className="px-5 py-4">
              <ul className="space-y-1.5">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-center gap-2 text-xs text-muted-foreground">
                    <CheckIcon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                    {f}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* CTA */}
          <div className="px-5 py-4">
            {isPaid ? (
              <form action={async () => { 'use server'; await createPortalSession() }}>
                <Button type="submit" variant="outline" className="w-full">
                  Manage subscription
                </Button>
              </form>
            ) : (
              <form action={async () => { 'use server'; await createCheckoutSession() }}>
                <Button
                  type="submit"
                  className="w-full bg-foreground text-background hover:bg-foreground/90 font-medium"
                >
                  Upgrade to {plan.name}
                </Button>
              </form>
            )}
          </div>

        </div>
      </section>
    </div>
  )
}
