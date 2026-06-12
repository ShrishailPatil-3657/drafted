"use server"

import { createClient } from "@/lib/supabase/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { redirect } from "next/navigation"
import type { AbCohort } from "@/lib/payments/client"

export async function sendOtp(email: string): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: true },
  })
  if (error) return { error: error.message }
  return {}
}

export async function verifyOtp(
  email: string,
  token: string,
  betaToken?: string
): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { data, error } = await supabase.auth.verifyOtp({
    email,
    token,
    type: "email",
  })

  if (error || !data.user) {
    return { error: error?.message ?? "Invalid or expired code. Try again." }
  }

  const userId = data.user.id

  // Ensure a subscription row exists; assign A/B cohort on first-time creation
  const admin = createAdminClient()
  const { data: existingSub } = await admin
    .from("subscriptions")
    .select("id, ab_cohort")
    .eq("user_id", userId)
    .maybeSingle()

  if (!existingSub) {
    const cohort: AbCohort = Math.random() < 0.5 ? "a" : "b"
    await admin.from("subscriptions").insert({
      user_id: userId,
      status: "free",
      plan: "starter",
      ab_cohort: cohort,
    })

    // Fire-and-forget PostHog identify (server-side)
    const phKey = process.env.NEXT_PUBLIC_POSTHOG_KEY
    const phHost = process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://app.posthog.com"
    if (phKey) {
      fetch(`${phHost}/capture/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          api_key: phKey,
          event: "$identify",
          distinct_id: userId,
          properties: {
            $set: { pricing_ab_cohort: cohort, email: data.user.email },
          },
        }),
      }).catch(() => {}) // non-blocking
    }
  } else if (!existingSub.ab_cohort) {
    // Back-fill cohort for existing rows that predate this change
    const cohort: AbCohort = Math.random() < 0.5 ? "a" : "b"
    await admin
      .from("subscriptions")
      .update({ ab_cohort: cohort })
      .eq("user_id", userId)
  }

  if (betaToken) {
    const { validateAndUseBetaToken, trackBetaEvent, sendBetaWelcomeEmail } =
      await import("@/actions/beta")
    const activated = await validateAndUseBetaToken(betaToken, userId)
    if (activated) {
      const name =
        (data.user.user_metadata?.full_name as string | undefined) ??
        email.split("@")[0] ??
        "there"
      if (!existingSub) {
        sendBetaWelcomeEmail(email, name).catch(() => {})
      }
      trackBetaEvent(userId, "beta_signup").catch(() => {})
    }
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("onboarding_completed")
    .eq("id", userId)
    .single()

  redirect(profile?.onboarding_completed ? "/dashboard" : "/onboarding")
}

export async function signOut(): Promise<void> {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect("/login")
}
