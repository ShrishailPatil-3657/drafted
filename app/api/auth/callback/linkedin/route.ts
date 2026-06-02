import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import {
  exchangeCodeForToken,
  fetchLinkedInUserInfo,
  saveLinkedInConnection,
} from "@/lib/linkedin/connection"

/**
 * LinkedIn OAuth callback. Registered redirect URI on the LinkedIn app:
 *   http://localhost:3000/api/auth/callback/linkedin   (dev)
 *   https://drafted-drab.vercel.app/api/auth/callback/linkedin   (prod)
 *
 * Validates CSRF state, exchanges the code for an access token, fetches the
 * member identity, and stores the connection (service-role, token off-browser).
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl
  const dash = (status: string) => NextResponse.redirect(new URL(`/dashboard?linkedin=${status}`, request.url))

  // LinkedIn returned an error (e.g. user denied consent).
  if (searchParams.get("error")) {
    const res = dash("denied")
    res.cookies.delete("li_oauth_state")
    return res
  }

  const code = searchParams.get("code")
  const state = searchParams.get("state")
  const storedState = request.cookies.get("li_oauth_state")?.value

  if (!code || !state || !storedState || state !== storedState) {
    const res = dash("error")
    res.cookies.delete("li_oauth_state")
    return res
  }

  // Must be the signed-in user we're attaching the connection to.
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.redirect(new URL("/login", request.url))
  }

  try {
    const token = await exchangeCodeForToken({ code, origin })
    const userInfo = await fetchLinkedInUserInfo(token.access_token)
    await saveLinkedInConnection({
      userId: user.id,
      accessToken: token.access_token,
      expiresIn: token.expires_in,
      scope: token.scope,
      userInfo,
    })
  } catch (err) {
    console.error("[linkedin callback]", err)
    const res = dash("error")
    res.cookies.delete("li_oauth_state")
    return res
  }

  const res = dash("connected")
  res.cookies.delete("li_oauth_state")
  return res
}
