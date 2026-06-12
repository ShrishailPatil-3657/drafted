import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'
import { PLAN_LIMITS, type Plan } from '@/lib/payments/client'

// Free-tier hard limits (before any subscription)
export const IDEAS_PER_MONTH = 3
export const POSTS_PER_MONTH = 9 // 3 ideas × 3 variations

export type MonthlyUsage = {
  ideasUsed: number
  postsGenerated: number
  ideasLimit: number
  postsLimit: number
  isPaid: boolean
  isBeta: boolean
  hasAccess: boolean
  plan: Plan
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
      .select('status, plan, is_beta')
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
  // The `plan` column can hold values outside our pricing tiers (e.g.
  // 'beta_testing'). Normalize to a known Plan so PLAN_LIMITS[plan] is never
  // undefined — indexing it with a raw string crashed the dashboard render.
  const plan: Plan = subRes.data?.plan === 'pro' ? 'pro' : 'starter'
  const isBeta = subRes.data?.is_beta ?? false
  const isPaid = subStatus === 'active' || subStatus === 'trialing'
  const hasAccess = isBeta || isPaid

  const planLimits = PLAN_LIMITS[plan]
  // Beta testers get full, unmetered access for the duration of the beta.
  const ideasLimit = isBeta
    ? Infinity
    : hasAccess ? planLimits.ideasPerMonth : IDEAS_PER_MONTH
  const postsLimit = isBeta
    ? Infinity
    : hasAccess
      ? (planLimits.ideasPerMonth === Infinity ? Infinity : planLimits.ideasPerMonth * planLimits.variationsPerIdea)
      : POSTS_PER_MONTH

  const ideasUsed = (capturesRes.count ?? 0) + (createPostRes.count ?? 0)
  const postsGenerated = postsRes.count ?? 0

  return {
    ideasUsed,
    postsGenerated,
    ideasLimit,
    postsLimit,
    isPaid,
    isBeta,
    hasAccess,
    plan,
    resetsOn: nextMonthReset(),
  }
}

export function isAtIdeaLimit(u: MonthlyUsage): boolean {
  return !u.hasAccess && u.ideasUsed >= u.ideasLimit
}

export function isAtPostLimit(u: MonthlyUsage): boolean {
  return !u.hasAccess && u.postsGenerated >= u.postsLimit
}

export function ideasRemaining(u: MonthlyUsage): number {
  if (u.hasAccess && u.ideasLimit === Infinity) return Infinity
  if (u.hasAccess) return Math.max(0, u.ideasLimit - u.ideasUsed)
  return Math.max(0, u.ideasLimit - u.ideasUsed)
}
