import { NextRequest, NextResponse } from 'next/server'
import { validateEvent, WebhookVerificationError } from '@polar-sh/sdk/webhooks'
import { createAdminClient } from '@/lib/supabase/admin'
import { resolveProduct } from '@/lib/payments/client'

// Map Polar's subscription status to our internal subscriptions.status values.
function mapStatus(polarStatus: string): string {
  switch (polarStatus) {
    case 'active':
      return 'active'
    case 'trialing':
      return 'trialing'
    case 'past_due':
    case 'unpaid':
      return 'past_due'
    case 'canceled':
      return 'canceled'
    case 'incomplete':
      return 'incomplete'
    case 'incomplete_expired':
      return 'expired'
    default:
      return 'free'
  }
}

// Pull our user id from the metadata propagated from the checkout session.
function userIdFrom(metadata: Record<string, string | number | boolean> | null | undefined): string | null {
  const value = metadata?.user_id
  return typeof value === 'string' ? value : null
}

export async function POST(req: NextRequest) {
  const rawBody = await req.text()

  const secret = process.env.POLAR_WEBHOOK_SECRET
  if (!secret) {
    return NextResponse.json({ error: 'Webhook secret not configured' }, { status: 500 })
  }

  let event: ReturnType<typeof validateEvent>
  try {
    event = validateEvent(rawBody, Object.fromEntries(req.headers), secret)
  } catch (err) {
    if (err instanceof WebhookVerificationError) {
      return NextResponse.json({ error: 'Invalid signature' }, { status: 403 })
    }
    throw err
  }

  const supabase = createAdminClient()

  switch (event.type) {
    case 'subscription.created':
    case 'subscription.active':
    case 'subscription.updated':
    case 'subscription.canceled':
    case 'subscription.uncanceled':
    case 'subscription.revoked': {
      const sub = event.data
      const userId = userIdFrom(sub.metadata)
      if (!userId) return NextResponse.json({ received: true })

      // Resolve plan / cycle / cohort straight from the product ID — deterministic,
      // independent of payload field naming.
      const meta = sub.productId ? resolveProduct(sub.productId) : null

      // A revoked subscription means access has actually ended (period over or
      // refunded). Otherwise trust the status Polar reports.
      const status = event.type === 'subscription.revoked' ? 'expired' : mapStatus(sub.status)

      await supabase.from('subscriptions').upsert(
        {
          user_id: userId,
          status,
          ...(meta ? { plan: meta.plan, billing_cycle: meta.cycle, ab_cohort: meta.cohort } : {}),
          current_period_end: sub.currentPeriodEnd
            ? new Date(sub.currentPeriodEnd).toISOString()
            : null,
          polar_subscription_id: sub.id,
          polar_customer_id: sub.customerId,
          // Once a real paid subscription is live, the user is no longer a beta
          // tester. Their data is untouched — only the flag flips.
          ...(status === 'active' || status === 'trialing' ? { is_beta: false } : {}),
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id' }
      )
      break
    }

    case 'order.refunded': {
      const userId = userIdFrom(event.data.metadata)
      if (!userId) return NextResponse.json({ received: true })

      await supabase
        .from('subscriptions')
        .update({ status: 'canceled', updated_at: new Date().toISOString() })
        .eq('user_id', userId)
      break
    }

    default:
      // Unhandled event — acknowledge and move on.
      break
  }

  return NextResponse.json({ received: true })
}
