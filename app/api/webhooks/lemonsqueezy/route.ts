import { createHmac, timingSafeEqual } from 'crypto'
import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import type { Plan, BillingCycle } from '@/lib/payments/client'

// Lemon Squeezy sends the raw body signature in X-Signature
async function verifySignature(req: NextRequest, rawBody: string): Promise<boolean> {
  const secret = process.env.LEMONSQUEEZY_WEBHOOK_SECRET
  if (!secret) return false

  const signature = req.headers.get('x-signature')
  if (!signature) return false

  const hmac = createHmac('sha256', secret).update(rawBody).digest('hex')
  try {
    return timingSafeEqual(Buffer.from(hmac, 'hex'), Buffer.from(signature, 'hex'))
  } catch {
    return false
  }
}

// Infer billing cycle from LS interval + interval_count
function resolveBillingCycle(interval: string, intervalCount: number): BillingCycle {
  if (interval === 'year') return 'yearly'
  if (interval === 'month' && intervalCount === 6) return '6month'
  return 'monthly'
}

export async function POST(req: NextRequest) {
  const rawBody = await req.text()

  const valid = await verifySignature(req, rawBody)
  if (!valid) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 401 })
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let payload: any
  try {
    payload = JSON.parse(rawBody)
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const eventName: string = payload?.meta?.event_name ?? ''
  const attrs = payload?.data?.attributes ?? {}
  const customData = payload?.meta?.custom_data ?? {}

  const userId: string | undefined = customData?.user_id
  if (!userId) {
    // No user_id in custom data — can't process
    return NextResponse.json({ received: true })
  }

  const supabase = createAdminClient()

  switch (eventName) {
    case 'subscription_created': {
      const trialEndsAt: string | null = attrs.trial_ends_at ?? null
      const interval: string = attrs.variant_name?.includes('year') ? 'year' : 'month'
      const intervalCount: number = attrs.variant_name?.includes('6') ? 6 : 1
      const billingCycle = resolveBillingCycle(interval, intervalCount)

      // Determine plan from variant name (expects "Starter …" or "Pro …")
      const variantName: string = attrs.variant_name ?? ''
      const plan: Plan = variantName.toLowerCase().startsWith('pro') ? 'pro' : 'starter'

      await supabase
        .from('subscriptions')
        .upsert(
          {
            user_id: userId,
            status: trialEndsAt ? 'trialing' : 'active',
            plan,
            billing_cycle: billingCycle,
            trial_ends_at: trialEndsAt,
            current_period_end: attrs.renews_at ?? null,
            lemonsqueezy_subscription_id: String(payload.data.id),
            lemonsqueezy_customer_id: String(attrs.customer_id),
            // Graduate beta testers into a normal paid customer. Their data
            // (voice profile, memory, posts) is untouched — only the flag flips.
            is_beta: false,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'user_id' }
        )
      break
    }

    case 'subscription_updated': {
      const trialEndsAt: string | null = attrs.trial_ends_at ?? null
      const statusMap: Record<string, string> = {
        active: 'active',
        on_trial: 'trialing',
        cancelled: 'canceled',
        expired: 'expired',
        past_due: 'past_due',
        unpaid: 'past_due',
        paused: 'canceled',
      }
      const newStatus = statusMap[attrs.status] ?? 'free'

      await supabase
        .from('subscriptions')
        .update({
          status: newStatus,
          // Once a paid subscription is active, the user is no longer a beta tester.
          ...(newStatus === 'active' ? { is_beta: false } : {}),
          trial_ends_at: trialEndsAt,
          current_period_end: attrs.renews_at ?? null,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', userId)
      break
    }

    case 'subscription_cancelled':
      await supabase
        .from('subscriptions')
        .update({ status: 'canceled', updated_at: new Date().toISOString() })
        .eq('user_id', userId)
      break

    case 'subscription_expired':
      await supabase
        .from('subscriptions')
        .update({ status: 'expired', updated_at: new Date().toISOString() })
        .eq('user_id', userId)
      break

    case 'order_refunded':
      await supabase
        .from('subscriptions')
        .update({ status: 'canceled', updated_at: new Date().toISOString() })
        .eq('user_id', userId)
      break

    default:
      // Unhandled event — acknowledge and move on
      break
  }

  return NextResponse.json({ received: true })
}
