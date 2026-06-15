"use client"

import { useEffect } from "react"
import { usePostHog } from "posthog-js/react"

/**
 * Fires a single `paywall_reached` event when an onboarded user lands on pricing
 * because they lack an active plan. Lets us measure the onboarding → trial
 * drop-off and segment it by A/B price cohort. Client-side so it rides the
 * already-identified PostHog session.
 */
export function PaywallTracker({
  reason,
  cohort,
}: {
  reason: string
  cohort: string
}) {
  const ph = usePostHog()

  useEffect(() => {
    if (!ph) return
    ph.capture("paywall_reached", { reason, ab_cohort: cohort })
  }, [ph, reason, cohort])

  return null
}
