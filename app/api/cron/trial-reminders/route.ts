import { NextResponse } from 'next/server'
import { Resend } from 'resend'
import { createAdminClient } from '@/lib/supabase/admin'
import { trialReminderHtml, trialReminderText } from '@/lib/email/trial-reminder'
import { PRICES, type Plan, type BillingCycle, type AbCohort } from '@/lib/payments/client'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

function authorized(req: Request): boolean {
  const secret = process.env.CRON_SECRET
  if (!secret) return false
  const header = req.headers.get('authorization') ?? ''
  const expected = `Bearer ${secret}`
  if (header.length !== expected.length) return false
  let diff = 0
  for (let i = 0; i < header.length; i++) diff |= header.charCodeAt(i) ^ expected.charCodeAt(i)
  return diff === 0
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })
}

export async function GET(req: Request) {
  if (!authorized(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const supabase = createAdminClient()
  const resend = new Resend(process.env.RESEND_API_KEY)

  // Self-service billing lives on the app's settings page, which opens the Polar
  // customer portal via createPortalSession().
  const manageBillingUrl = `${process.env.NEXT_PUBLIC_APP_URL ?? 'https://app.draftedos.com'}/dashboard/settings`

  // Find trialing subscriptions where trial ends exactly 5 days from now (UTC date match)
  const targetDate = new Date()
  targetDate.setUTCDate(targetDate.getUTCDate() + 5)
  const targetDateStr = targetDate.toISOString().slice(0, 10) // YYYY-MM-DD

  const { data: subs, error } = await supabase
    .from('subscriptions')
    .select('user_id, plan, billing_cycle, ab_cohort, trial_ends_at')
    .eq('status', 'trialing')
    .gte('trial_ends_at', `${targetDateStr}T00:00:00Z`)
    .lt('trial_ends_at', `${targetDateStr}T23:59:59Z`)

  if (error) {
    console.error('[trial-reminders] DB error:', error)
    return NextResponse.json({ error: 'DB query failed' }, { status: 500 })
  }

  if (!subs || subs.length === 0) {
    return NextResponse.json({ sent: 0 })
  }

  // Fetch user emails from auth
  const userIds = subs.map((s) => s.user_id)
  const { data: users } = await supabase.auth.admin.listUsers()
  const emailMap = new Map(
    (users?.users ?? [])
      .filter((u) => userIds.includes(u.id))
      .map((u) => [u.id, { email: u.email ?? '', name: (u.user_metadata?.full_name as string) || 'there' }])
  )

  let sent = 0
  for (const sub of subs) {
    const user = emailMap.get(sub.user_id)
    if (!user?.email) continue

    const plan = (sub.plan ?? 'starter') as Plan
    const cycle = (sub.billing_cycle ?? 'monthly') as BillingCycle
    const cohort = (sub.ab_cohort ?? 'b') as AbCohort
    const chargeAmount = PRICES[plan][cycle][cohort]
    const planName = plan === 'pro' ? 'Pro' : 'Starter'

    const { error: sendError } = await resend.emails.send({
      from: 'Drafted OS <hello@draftedos.com>',
      to: [user.email],
      subject: `Your Drafted trial ends in 5 days`,
      html: trialReminderHtml({
        name: user.name,
        planName,
        chargeAmount,
        chargeDate: formatDate(sub.trial_ends_at!),
        manageBillingUrl,
      }),
      text: trialReminderText({
        name: user.name,
        planName,
        chargeAmount,
        chargeDate: formatDate(sub.trial_ends_at!),
        manageBillingUrl,
      }),
    })

    if (sendError) {
      console.error(`[trial-reminders] Failed to send to ${user.email}:`, sendError)
    } else {
      sent++
    }
  }

  console.log(`[trial-reminders] Sent ${sent}/${subs.length} reminders`)
  return NextResponse.json({ sent, total: subs.length })
}
