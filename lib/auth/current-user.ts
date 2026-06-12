import 'server-only'
import { cache } from 'react'
import { createClient } from '@/lib/supabase/server'

/**
 * Request-scoped current user. React `cache()` memoizes per render pass, so the
 * dashboard layout, page, and any nested server components share a single
 * `auth.getUser()` round-trip instead of each re-authenticating.
 */
export const getCurrentUser = cache(async () => {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  return user
})

export type DashboardProfile = {
  onboarding_completed: boolean
  full_name: string | null
  avatar_url: string | null
}

/**
 * Request-scoped profile for the current user. Cached so the layout (auth +
 * onboarding guard) and the page (greeting name) don't each query `profiles`.
 */
export const getProfile = cache(async (): Promise<DashboardProfile | null> => {
  const user = await getCurrentUser()
  if (!user) return null
  const supabase = await createClient()
  const { data } = await supabase
    .from('profiles')
    .select('onboarding_completed, full_name, avatar_url')
    .eq('id', user.id)
    .single()
  return data
})
