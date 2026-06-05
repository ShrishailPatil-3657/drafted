import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { PLANS } from '@/lib/payments/client'
import { createCheckoutSession } from '@/actions/stripe'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { CheckIcon } from 'lucide-react'

export const metadata = { title: 'Pricing — Drafted OS' }

export default async function PricingPage({
  searchParams,
}: {
  searchParams: Promise<{ checkout?: string }>
}) {
  const { checkout } = await searchParams
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const plan = PLANS.starter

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

        <div className="text-center mb-16 max-w-xl">
          <p className="text-sm font-medium text-zinc-500 uppercase tracking-widest mb-4">Pricing</p>
          <h1 className="text-4xl font-semibold text-zinc-50 tracking-tight mb-4">
            One plan. No surprises.
          </h1>
          <p className="text-zinc-400 text-lg">
            Your voice. Your posts. Published consistently — without the hours.
          </p>
        </div>

        <div className="w-full max-w-sm">
          <div className="relative rounded-2xl border border-zinc-700 bg-zinc-900 p-8">
            <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 bg-zinc-50 text-zinc-950 text-xs font-medium px-3 py-1">
              Everything included
            </Badge>

            <div className="mb-8">
              <p className="text-sm font-medium text-zinc-400 mb-1">{plan.name}</p>
              <div className="flex items-baseline gap-1">
                <span className="text-5xl font-semibold text-zinc-50">${plan.price}</span>
                <span className="text-zinc-500 text-sm">/ month</span>
              </div>
              <p className="text-zinc-500 text-sm mt-2">Cancel any time. No contracts.</p>
            </div>

            <ul className="space-y-3 mb-8">
              {plan.features.map((feature) => (
                <li key={feature} className="flex items-center gap-3 text-sm text-zinc-300">
                  <CheckIcon className="h-4 w-4 text-zinc-400 shrink-0" />
                  {feature}
                </li>
              ))}
            </ul>

            {user ? (
              <form
                action={async () => {
                  'use server'
                  await createCheckoutSession()
                }}
              >
                <Button
                  type="submit"
                  className="w-full bg-zinc-50 text-zinc-950 hover:bg-zinc-200 font-medium"
                >
                  Get started — ${plan.price}/mo
                </Button>
              </form>
            ) : (
              <Link href="/login">
                <Button className="w-full bg-zinc-50 text-zinc-950 hover:bg-zinc-200 font-medium">
                  Sign up to get started
                </Button>
              </Link>
            )}
          </div>

          <p className="text-center text-xs text-zinc-600 mt-6">
            Secured by Stripe. Payments are encrypted.
          </p>
        </div>
      </main>
    </div>
  )
}
