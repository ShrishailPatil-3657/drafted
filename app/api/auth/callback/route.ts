import { createClient } from "@/lib/supabase/server"
import { NextRequest, NextResponse } from "next/server"

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code")
  if (!code) {
    return NextResponse.redirect(new URL("/login", request.url))
  }

  const supabase = await createClient()
  const { data, error } = await supabase.auth.exchangeCodeForSession(code)

  if (error || !data.user) {
    return NextResponse.redirect(new URL("/login?error=oauth_failed", request.url))
  }

  const betaToken = request.cookies.get("beta_token")?.value
  if (betaToken) {
    const { validateAndUseBetaToken, trackBetaEvent, sendBetaWelcomeEmail } =
      await import("@/actions/beta")
    const activated = await validateAndUseBetaToken(
      betaToken,
      data.user.id,
      data.user.email ?? undefined
    )
    if (activated) {
      trackBetaEvent(data.user.id, "beta_signup").catch(() => {})
      const email = data.user.email ?? ""
      const name =
        (data.user.user_metadata?.full_name as string | undefined) ??
        email.split("@")[0] ??
        "there"
      sendBetaWelcomeEmail(email, name).catch(() => {})
    }
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("onboarding_completed")
    .eq("id", data.user.id)
    .single()

  const dest = profile?.onboarding_completed ? "/dashboard" : "/onboarding"
  const response = NextResponse.redirect(new URL(dest, request.url))

  if (betaToken) {
    response.cookies.set("beta_token", "", { path: "/", maxAge: 0 })
  }

  return response
}
