import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getSubscriptionStatus, createPortalSession, createCheckoutSession } from '@/actions/stripe'
import { PLANS, FREE_POST_LIMIT } from '@/lib/payments/client'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { CheckIcon, MicIcon, ArrowRightIcon } from 'lucide-react'
import Link from 'next/link'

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
    free: 'bg-zinc-800 text-zinc-400',
    trialing: 'bg-blue-900/50 text-blue-300',
    active: 'bg-emerald-900/50 text-emerald-300',
    canceled: 'bg-zinc-800 text-zinc-400',
    past_due: 'bg-amber-900/50 text-amber-300',
    incomplete: 'bg-zinc-800 text-zinc-400',
  }

  const status = subscription?.status ?? 'free'
  const isPaid = subscription?.isPaid ?? false
  const postsGenerated = subscription?.postsGenerated ?? 0

  return (
    <div className="max-w-2xl mx-auto px-4 py-12 space-y-10">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-50 tracking-tight">Settings</h1>
        <p className="text-sm text-zinc-500 mt-1">Account and subscription</p>
      </div>

      {/* Account */}
      <section className="space-y-4">
        <h2 className="text-sm font-medium text-zinc-400 uppercase tracking-widest">Account</h2>
        <div className="rounded-xl border border-zinc-800 bg-zinc-900 divide-y divide-zinc-800">
          <div className="px-5 py-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-zinc-500 mb-0.5">Name</p>
              <p className="text-sm text-zinc-200">{profile?.full_name ?? '—'}</p>
            </div>
          </div>
          <div className="px-5 py-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-zinc-500 mb-0.5">Email</p>
              <p className="text-sm text-zinc-200">{user.email}</p>
            </div>
          </div>
        </div>
      </section>

      <Separator className="border-zinc-800" />

      {/* Voice Profile */}
      <section className="space-y-4">
        <h2 className="text-sm font-medium text-zinc-400 uppercase tracking-widest">Voice Profile</h2>
        <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-zinc-800 flex items-center justify-center">
              <MicIcon className="h-4 w-4 text-zinc-400" />
            </div>
            <div>
              <p className="text-sm font-medium text-zinc-200">Your voice profile</p>
              <p className="text-xs text-zinc-500">The AI model of how you write and think</p>
            </div>
          </div>
          <Link href="/dashboard/voice">
            <Button variant="outline" size="sm" className="border-zinc-700 text-zinc-300 hover:bg-zinc-800 gap-1.5">
              View <ArrowRightIcon className="h-3.5 w-3.5" />
            </Button>
          </Link>
        </div>
      </section>

      <Separator className="border-zinc-800" />

      {/* Subscription */}
      <section className="space-y-4">
        <h2 className="text-sm font-medium text-zinc-400 uppercase tracking-widest">Subscription</h2>
        <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-5 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-zinc-200">
                {isPaid ? plan.name : 'Free'}
              </p>
              <p className="text-xs text-zinc-500 mt-0.5">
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
                  <li key={f} className="flex items-center gap-2 text-xs text-zinc-400">
                    <CheckIcon className="h-3.5 w-3.5 text-zinc-500 shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>
              <form action={async () => { 'use server'; await createPortalSession() }}>
                <Button
                  type="submit"
                  variant="outline"
                  className="border-zinc-700 text-zinc-300 hover:bg-zinc-800 w-full"
                >
                  Manage subscription
                </Button>
              </form>
            </>
          ) : (
            <form action={async () => { 'use server'; await createCheckoutSession() }}>
              <Button
                type="submit"
                className="w-full bg-zinc-50 text-zinc-950 hover:bg-zinc-200 font-medium"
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
