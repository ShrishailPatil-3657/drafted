import { createAdminClient } from "@/lib/supabase/admin"

/**
 * LinkedIn OAuth + connection layer. Server-side only.
 *
 * Scopes we request. `openid profile email` come from the "Sign In with
 * LinkedIn using OpenID Connect" product (identity); `w_member_social` comes
 * from "Share on LinkedIn" (publish posts on the member's behalf). We request
 * w_member_social now so a single consent also covers future publishing — no
 * re-consent needed when scheduling goes live.
 *
 * Note: none of these scopes grant post analytics (impressions / followers /
 * engagement). That data is not available for personal members via the API.
 */
export const LINKEDIN_SCOPES = ["openid", "profile", "email", "w_member_social"]

const AUTHORIZE_URL = "https://www.linkedin.com/oauth/v2/authorization"
const TOKEN_URL = "https://www.linkedin.com/oauth/v2/accessToken"
const USERINFO_URL = "https://api.linkedin.com/v2/userinfo"

/** The redirect URI must exactly match one registered on the LinkedIn app. */
export function linkedinRedirectUri(origin: string) {
  return `${origin}/api/auth/callback/linkedin`
}

export function buildAuthorizeUrl(params: { origin: string; state: string }) {
  const url = new URL(AUTHORIZE_URL)
  url.searchParams.set("response_type", "code")
  url.searchParams.set("client_id", process.env.LINKEDIN_CLIENT_ID ?? "")
  url.searchParams.set("redirect_uri", linkedinRedirectUri(params.origin))
  url.searchParams.set("state", params.state)
  url.searchParams.set("scope", LINKEDIN_SCOPES.join(" "))
  return url.toString()
}

type TokenResponse = {
  access_token: string
  expires_in: number
  scope?: string
}

export async function exchangeCodeForToken(params: {
  code: string
  origin: string
}): Promise<TokenResponse> {
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code: params.code,
    redirect_uri: linkedinRedirectUri(params.origin),
    client_id: process.env.LINKEDIN_CLIENT_ID ?? "",
    client_secret: process.env.LINKEDIN_CLIENT_SECRET ?? "",
  })

  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  })

  if (!res.ok) {
    const detail = await res.text()
    throw new Error(`LinkedIn token exchange failed (${res.status}): ${detail}`)
  }
  return (await res.json()) as TokenResponse
}

type UserInfo = {
  sub: string
  name?: string
  email?: string
  picture?: string
}

export async function fetchLinkedInUserInfo(accessToken: string): Promise<UserInfo> {
  const res = await fetch(USERINFO_URL, {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  if (!res.ok) {
    const detail = await res.text()
    throw new Error(`LinkedIn userinfo failed (${res.status}): ${detail}`)
  }
  return (await res.json()) as UserInfo
}

export async function saveLinkedInConnection(input: {
  userId: string
  accessToken: string
  expiresIn: number
  scope?: string
  userInfo: UserInfo
}) {
  const admin = createAdminClient()
  const expiresAt = new Date(Date.now() + input.expiresIn * 1000).toISOString()

  const { error } = await admin.from("linkedin_connections").upsert(
    {
      user_id: input.userId,
      linkedin_sub: input.userInfo.sub,
      name: input.userInfo.name ?? null,
      email: input.userInfo.email ?? null,
      picture: input.userInfo.picture ?? null,
      access_token: input.accessToken,
      scope: input.scope ?? null,
      expires_at: expiresAt,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" }
  )

  if (error) throw new Error(`Failed to save LinkedIn connection: ${error.message}`)
}

export type LinkedInConnectionSummary = {
  connected: boolean
  name: string | null
  picture: string | null
  expired: boolean
}

/**
 * Connection status for a user. Reads via the service role (tokens never reach
 * the browser); returns only non-sensitive summary fields, not the token.
 */
export async function getLinkedInConnection(
  userId: string
): Promise<LinkedInConnectionSummary> {
  const admin = createAdminClient()
  const { data } = await admin
    .from("linkedin_connections")
    .select("name, picture, expires_at")
    .eq("user_id", userId)
    .maybeSingle()

  if (!data) return { connected: false, name: null, picture: null, expired: false }

  const expired = data.expires_at ? new Date(data.expires_at).getTime() < Date.now() : false
  return { connected: true, name: data.name, picture: data.picture, expired }
}

/**
 * Server-only: fetch the stored access token + member id for publishing.
 * Never call this from client code or expose its result to the browser.
 */
export async function getLinkedInToken(userId: string): Promise<{
  accessToken: string
  linkedinSub: string
  expired: boolean
} | null> {
  const admin = createAdminClient()
  const { data } = await admin
    .from("linkedin_connections")
    .select("access_token, linkedin_sub, expires_at")
    .eq("user_id", userId)
    .maybeSingle()

  if (!data) return null
  const expired = data.expires_at ? new Date(data.expires_at).getTime() < Date.now() : false
  return { accessToken: data.access_token, linkedinSub: data.linkedin_sub, expired }
}
