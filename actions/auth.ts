"use server"

import { createClient } from "@/lib/supabase/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { redirect } from "next/navigation"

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

  // Log the login for admin activity tracking. Fire-and-forget via the
  // service-role client (user_events has no public RLS policy) so a logging
  // hiccup never blocks sign-in.
  createAdminClient()
    .from("user_events")
    .insert({ user_id: userId, event_type: "login" })
    .then(() => {}, () => {})

  // The signup trigger (assign_beta_plan_on_signup) creates the subscription row
  // — valid plan + a randomly assigned A/B cohort — when the auth user is
  // created, so it already exists here. Read the cohort for analytics only.
  const { data: sub } = await supabase
    .from("subscriptions")
    .select("ab_cohort")
    .eq("user_id", userId)
    .maybeSingle()

  // Fire-and-forget PostHog identify (server-side) with the pricing cohort.
  // $identify is idempotent, so running it on every sign-in is harmless.
  const phKey = process.env.NEXT_PUBLIC_POSTHOG_KEY
  const phHost = process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://app.posthog.com"
  if (phKey && sub?.ab_cohort) {
    fetch(`${phHost}/capture/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        api_key: phKey,
        event: "$identify",
        distinct_id: userId,
        properties: {
          $set: { pricing_ab_cohort: sub.ab_cohort, email: data.user.email },
        },
      }),
    }).catch(() => {}) // non-blocking
  }

  if (betaToken) {
    const { validateAndUseBetaToken, trackBetaEvent, sendBetaWelcomeEmail } =
      await import("@/actions/beta")
    const activated = await validateAndUseBetaToken(betaToken, userId, email)
    if (activated) {
      // Token activation succeeds only once per invite, so this branch is the
      // user's first beta redemption — safe to send the welcome email.
      const name =
        (data.user.user_metadata?.full_name as string | undefined) ??
        email.split("@")[0] ??
        "there"
      sendBetaWelcomeEmail(email, name).catch(() => {})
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

  // Log the logout before tearing down the session, while we can still read the
  // user. Fire-and-forget via the service-role client.
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (user) {
    await createAdminClient()
      .from("user_events")
      .insert({ user_id: user.id, event_type: "logout" })
      .then(() => {}, () => {})
  }

  await supabase.auth.signOut()
  redirect("/login")
}
