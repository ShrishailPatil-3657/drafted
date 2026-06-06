import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'

export const IDEAS_PER_MONTH = 30
export const POSTS_PER_MONTH = 90

export type MonthlyUsage = {
  ideasUsed: number
  postsGenerated: number
  ideasLimit: number
  postsLimit: number
  isPaid: boolean
  /** Resets the 1st of next month. ISO date string YYYY-MM-DD. */
  resetsOn: string
}

function monthStart(): string {
  const d = new Date()
  d.setDate(1)
  d.setHours(0, 0, 0, 0)
  return d.toISOString()
}

function nextMonthReset(): string {
  const d = new Date()
  d.setMonth(d.getMonth() + 1, 1)
  return d.toISOString().slice(0, 10)
}

export async function getMonthlyUsage(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: SupabaseClient<any>,
  userId: string
): Promise<MonthlyUsage> {
  const since = monthStart()

  const [subRes, capturesRes, createPostRes, postsRes] = await Promise.all([
    supabase
      .from('subscriptions')
      .select('status')
      .eq('user_id', userId)
      .maybeSingle(),
    supabase
      .from('captures')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .gte('created_at', since),
    // Posts from the create-post flow have no capture_id
    supabase
      .from('posts')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .is('capture_id', null)
      .gte('created_at', since),
    supabase
      .from('posts')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .gte('created_at', since),
  ])

  const subStatus = subRes.data?.status ?? 'free'
  const isPaid = subStatus === 'active' || subStatus === 'trialing'

  const ideasUsed = (capturesRes.count ?? 0) + (createPostRes.count ?? 0)
  const postsGenerated = postsRes.count ?? 0

  return {
    ideasUsed,
    postsGenerated,
    ideasLimit: IDEAS_PER_MONTH,
    postsLimit: POSTS_PER_MONTH,
    isPaid,
    resetsOn: nextMonthReset(),
  }
}

export function isAtIdeaLimit(u: MonthlyUsage): boolean {
  return !u.isPaid && u.ideasUsed >= u.ideasLimit
}

export function isAtPostLimit(u: MonthlyUsage): boolean {
  return !u.isPaid && u.postsGenerated >= u.postsLimit
}

export function ideasRemaining(u: MonthlyUsage): number {
  if (u.isPaid) return Infinity
  return Math.max(0, u.ideasLimit - u.ideasUsed)
}
