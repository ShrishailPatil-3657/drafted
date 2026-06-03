import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { buildAuthorizeUrl } from "@/lib/linkedin/connection"

/**
 * Kicks off LinkedIn OAuth. Must be hit by a signed-in user. Generates a CSRF
 * `state`, stores it in an httpOnly cookie, and redirects to LinkedIn's consent
 * screen. The callback validates the cookie before trusting the response.
 */
export async function GET(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.redirect(new URL("/login", request.url))
  }

  if (!process.env.LINKEDIN_CLIENT_ID || !process.env.LINKEDIN_CLIENT_SECRET) {
    return NextResponse.redirect(new URL("/dashboard?linkedin=misconfigured", request.url))
  }

  const state = crypto.randomUUID()
  const origin = request.nextUrl.origin
  const authorizeUrl = buildAuthorizeUrl({ origin, state })

  const response = NextResponse.redirect(authorizeUrl)
  response.cookies.set("li_oauth_state", state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 600, // 10 minutes to complete the flow
  })
  return response
}
