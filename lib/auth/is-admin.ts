import 'server-only'
import { cache } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getCurrentUser } from '@/lib/auth/current-user'

// Bootstrap fallback: this user is always treated as admin even before the DB
// flag is seeded, so we can never lock ourselves out. The `profiles.is_admin`
// column is the real source of truth — env is only the seed.
const ADMIN_USER_ID = process.env.ADMIN_USER_ID ?? ''

// Company domain: every @draftedos.com account gets unlimited generation (but
// NOT admin access). Checked at runtime so future @draftedos.com signups
// inherit it automatically — no per-account seeding.
const UNLIMITED_EMAIL_DOMAIN = '@draftedos.com'

/** Whether an email belongs to the company domain (→ unlimited generation). */
export function isUnlimitedEmail(email: string | null | undefined): boolean {
  return !!email && email.toLowerCase().endsWith(UNLIMITED_EMAIL_DOMAIN)
}

/**
 * Whether a given user id is an admin. Reads `profiles.is_admin`, with the
 * bootstrap env id as a fallback. Pass any Supabase client (the caller decides
 * whether it's the request client or the service-role admin client).
 */
export async function isUserIdAdmin(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: SupabaseClient<any>,
  userId: string
): Promise<boolean> {
  if (ADMIN_USER_ID && userId === ADMIN_USER_ID) return true
  const { data } = await supabase
    .from('profiles')
    .select('is_admin')
    .eq('id', userId)
    .maybeSingle()
  return data?.is_admin ?? false
}

/**
 * Request-scoped admin check for the current user. Cached so the `/admin`
 * layout and any nested server component share a single round-trip.
 */
export const isCurrentUserAdmin = cache(async (): Promise<boolean> => {
  const user = await getCurrentUser()
  if (!user) return false
  const supabase = await createClient()
  return isUserIdAdmin(supabase, user.id)
})

/**
 * Gate for admin-only pages and server actions. Redirects non-admins to the
 * user dashboard. Server Actions are reachable as POST endpoints regardless of
 * which page calls them, so every admin action must call this itself.
 */
export async function requireAdmin(): Promise<void> {
  const user = await getCurrentUser()
  // No user means a transient/expired session (e.g. the Supabase token was
  // mid-refresh after a tab switch), not a non-admin. Re-auth via /login where
  // the proxy can actually rotate cookies, instead of silently bouncing an
  // admin into the user app.
  if (!user) {
    redirect('/login')
  }
  const supabase = await createClient()
  if (!(await isUserIdAdmin(supabase, user.id))) {
    redirect('/dashboard')
  }
}
