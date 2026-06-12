'use client'

import { useState, useTransition } from 'react'
import { CheckIcon } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  PRICES,
  BILLING_TOTALS,
  SAVINGS_LABEL,
  PLAN_FEATURES,
  PAYMENTS_LIVE,
  type Plan,
  type BillingCycle,
  type AbCohort,
} from '@/lib/payments/client'

type Props = {
  cohort: AbCohort
  isLoggedIn: boolean
  isBeta: boolean
  onCheckout: (plan: Plan, cycle: BillingCycle) => Promise<void>
}

const CYCLE_LABELS: Record<BillingCycle, string> = {
  monthly: 'Monthly',
  '6month': '6 Months',
  yearly: 'Yearly',
}

export function PricingPlans({ cohort, isLoggedIn, isBeta, onCheckout }: Props) {
  const [cycle, setCycle] = useState<BillingCycle>('monthly')
  const [pending, startTransition] = useTransition()

  function handleCheckout(plan: Plan) {
    startTransition(async () => {
      await onCheckout(plan, cycle)
    })
  }

  if (isBeta) {
    return (
      <div className="w-full max-w-sm mx-auto">
        <div className="rounded-2xl border border-zinc-700 bg-zinc-900 p-8 text-center">
          <Badge className="bg-zinc-800 text-zinc-300 text-xs mb-4">Beta access</Badge>
          <p className="text-zinc-300 text-sm">
            You have full access to Drafted OS as a beta tester. No payment needed.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="w-full max-w-2xl mx-auto">
      {/* Billing cycle toggle */}
      <div className="flex items-center justify-center gap-1 p-1 rounded-xl bg-zinc-900 border border-zinc-800 w-fit mx-auto mb-12">
        {(Object.keys(CYCLE_LABELS) as BillingCycle[]).map((c) => {
          const saving = SAVINGS_LABEL[c]
          return (
            <button
              key={c}
              onClick={() => setCycle(c)}
              className={`relative px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                cycle === c
                  ? 'bg-zinc-50 text-zinc-950'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {CYCLE_LABELS[c]}
              {saving && (
                <span className="ml-1.5 text-xs text-emerald-400 font-medium">{saving}</span>
              )}
            </button>
          )
        })}
      </div>

      {/* Plan cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Starter */}
        <PlanCard
          plan="starter"
          cycle={cycle}
          cohort={cohort}
          isLoggedIn={isLoggedIn}
          pending={pending}
          onCheckout={handleCheckout}
        />
        {/* Pro */}
        <PlanCard
          plan="pro"
          cycle={cycle}
          cohort={cohort}
          isLoggedIn={isLoggedIn}
          pending={pending}
          onCheckout={handleCheckout}
          highlighted
        />
      </div>

      <p className="text-center text-xs text-zinc-600 mt-6">
        {PAYMENTS_LIVE ? '14-day free trial — card required. Cancel any time.' : 'Billing launching soon.'}
      </p>
    </div>
  )
}

function PlanCard({
  plan,
  cycle,
  cohort,
  isLoggedIn,
  pending,
  onCheckout,
  highlighted = false,
}: {
  plan: Plan
  cycle: BillingCycle
  cohort: AbCohort
  isLoggedIn: boolean
  pending: boolean
  onCheckout: (plan: Plan) => void
  highlighted?: boolean
}) {
  const monthlyPrice = PRICES[plan][cycle][cohort]
  const billingTotal = BILLING_TOTALS[plan][cycle][cohort]
  const features = PLAN_FEATURES[plan]
  const planName = plan === 'pro' ? 'Pro' : 'Starter'

  const billingNote =
    cycle === 'monthly'
      ? 'billed monthly'
      : cycle === '6month'
      ? `$${billingTotal} billed every 6 months`
      : `$${billingTotal} billed yearly`

  return (
    <div
      className={`relative rounded-2xl border p-8 flex flex-col ${
        highlighted
          ? 'border-zinc-400 bg-zinc-900'
          : 'border-zinc-700 bg-zinc-900'
      }`}
    >
      {highlighted && (
        <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 bg-zinc-50 text-zinc-950 text-xs font-medium px-3 py-1">
          Most popular
        </Badge>
      )}

      <div className="mb-6">
        <p className="text-sm font-medium text-zinc-400 mb-1">{planName}</p>
        <div className="flex items-baseline gap-1">
          <span className="text-5xl font-semibold text-zinc-50">${monthlyPrice}</span>
          <span className="text-zinc-500 text-sm">/ mo</span>
        </div>
        <p className="text-zinc-600 text-xs mt-1.5">{billingNote}</p>
      </div>

      <ul className="space-y-3 mb-8 flex-1">
        {features.map((feature) => (
          <li key={feature} className="flex items-start gap-3 text-sm text-zinc-300">
            <CheckIcon className="h-4 w-4 text-zinc-400 shrink-0 mt-0.5" />
            {feature}
          </li>
        ))}
      </ul>

      {PAYMENTS_LIVE ? (
        isLoggedIn ? (
          <Button
            onClick={() => onCheckout(plan)}
            disabled={pending}
            className={`w-full font-medium ${
              highlighted
                ? 'bg-zinc-50 text-zinc-950 hover:bg-zinc-200'
                : 'bg-zinc-800 text-zinc-50 hover:bg-zinc-700'
            }`}
          >
            {pending ? 'Redirecting…' : `Start 14-day trial`}
          </Button>
        ) : (
          <a href="/login">
            <Button
              className={`w-full font-medium ${
                highlighted
                  ? 'bg-zinc-50 text-zinc-950 hover:bg-zinc-200'
                  : 'bg-zinc-800 text-zinc-50 hover:bg-zinc-700'
              }`}
            >
              Start 14-day trial
            </Button>
          </a>
        )
      ) : (
        <Button
          disabled
          className={`w-full font-medium cursor-not-allowed ${
            highlighted
              ? 'bg-zinc-50/40 text-zinc-950/60'
              : 'bg-zinc-800 text-zinc-500'
          }`}
        >
          Coming soon
        </Button>
      )}
    </div>
  )
}
