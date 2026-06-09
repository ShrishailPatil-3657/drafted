import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getSubscriptionStatus, createPortalSession, createCheckoutSession } from '@/actions/stripe'
import { PLANS, FREE_POST_LIMIT } from '@/lib/payments/client'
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

  const subscription = await getSubscriptionStatus()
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

  const status = subscription?.status ?? 'free'
  const isPaid = subscription?.isPaid ?? false
  const postsGenerated = subscription?.postsGenerated ?? 0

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
        <div className="rounded-xl border border-border bg-card p-5 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-foreground">
                {isPaid ? plan.name : 'Free'}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {postsGenerated} post{postsGenerated !== 1 ? 's' : ''} generated
                {!isPaid ? ` · ${Math.max(0, FREE_POST_LIMIT - postsGenerated)} free remaining` : ''}
              </p>
            </div>
            <Badge className={`text-xs font-medium border-0 ${statusColor[status]}`}>
              {statusLabel[status]}
            </Badge>
          </div>

          {isPaid ? (
            <>
              <ul className="space-y-1.5">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-center gap-2 text-xs text-muted-foreground">
                    <CheckIcon className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>
              <form action={async () => { 'use server'; await createPortalSession() }}>
                <Button
                  type="submit"
                  variant="outline"
                  className="w-full"
                >
                  Manage subscription
                </Button>
              </form>
            </>
          ) : (
            <form action={async () => { 'use server'; await createCheckoutSession() }}>
              <Button
                type="submit"
                className="w-full bg-foreground text-background hover:bg-foreground/90 font-medium"
              >
                Upgrade — ${plan.price}/month
              </Button>
            </form>
          )}
        </div>
      </section>
    </div>
  )
}
