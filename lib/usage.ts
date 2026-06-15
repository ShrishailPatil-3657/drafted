import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'
import { PLAN_LIMITS, type Plan } from '@/lib/payments/client'
import { isUnlimitedEmail } from '@/lib/auth/is-admin'

// Free-tier hard limits (before any subscription)
export const IDEAS_PER_MONTH = 3
export const POSTS_PER_MONTH = 9 // 3 ideas × 3 variations

// Shown when a beta tester's window has closed and they haven't subscribed.
export const BETA_ENDED_MESSAGE =
  'Your beta access has ended. Subscribe to keep posting — your voice profile and posts are saved.'

export type MonthlyUsage = {
  ideasUsed: number
  postsGenerated: number
  ideasLimit: number
  postsLimit: number
  isPaid: boolean
  isBeta: boolean
  /** Beta flag AND the global beta window is still open. */
  betaActive: boolean
  /** Beta tester whose window has closed and who hasn't subscribed yet. */
  betaExpired: boolean
  hasAccess: boolean
  plan: Plan
  /** Resets the 1st of next month. ISO date string YYYY-MM-DD. */
  resetsOn: string
}

/**
 * Whether the global beta window is still open. Driven by BETA_END_DATE; if it's
 * unset or unparseable we fail open (treat the window as open) so a config slip
 * never locks testers out mid-beta.
 */
export function betaWindowOpen(): boolean {
  const end = process.env.BETA_END_DATE
  if (!end) return true
  const t = new Date(end).getTime()
  if (Number.isNaN(t)) return true
  return Date.now() < t
}

export type AccessState = {
  /** Can reach the dashboard: active/trialing plan, active beta, admin, or company domain. */
  hasAccess: boolean
  /** Beta tester whose window has closed and who hasn't subscribed yet. */
  betaExpired: boolean
}

/**
 * Lightweight gate used by the dashboard layout — decides whether a user may
 * enter the app, without the usage-count queries `getMonthlyUsage` runs. Admins
 * and @draftedos.com always pass; otherwise access needs an active/trialing plan
 * or an open beta window.
 */
export async function getDashboardAccess(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: SupabaseClient<any>,
  userId: string,
  email?: string | null
): Promise<AccessState> {
  const [{ data: profile }, { data: sub }] = await Promise.all([
    supabase.from('profiles').select('is_admin').eq('id', userId).maybeSingle(),
    supabase.from('subscriptions').select('status, is_beta').eq('user_id', userId).maybeSingle(),
  ])

  const isAdmin =
    (profile?.is_admin ?? false) ||
    (!!process.env.ADMIN_USER_ID && userId === process.env.ADMIN_USER_ID)
  if (isAdmin || isUnlimitedEmail(email)) {
    return { hasAccess: true, betaExpired: false }
  }

  const status = sub?.status ?? 'free'
  const isBeta = sub?.is_beta ?? false
  const isPaid = status === 'active' || status === 'trialing'
  const betaActive = isBeta && betaWindowOpen()
  const betaExpired = isBeta && !betaActive && !isPaid

  return { hasAccess: betaActive || isPaid, betaExpired }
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
  userId: string,
  email?: string | null
): Promise<MonthlyUsage> {
  const since = monthStart()

  const [subRes, profileRes, capturesRes, createPostRes, postsRes] = await Promise.all([
    supabase
      .from('subscriptions')
      .select('status, plan, is_beta')
      .eq('user_id', userId)
      .maybeSingle(),
    supabase
      .from('profiles')
      .select('is_admin')
      .eq('id', userId)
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

  // Two tiers get unlimited, unmetered access — no plan limits, no beta window:
  //  1. Admins (profiles.is_admin; ADMIN_USER_ID env is a bootstrap fallback).
  //  2. Anyone on the company @draftedos.com domain (unlimited, but not admin).
  const isAdmin =
    (profileRes.data?.is_admin ?? false) ||
    (!!process.env.ADMIN_USER_ID && userId === process.env.ADMIN_USER_ID)
  if (isAdmin || isUnlimitedEmail(email)) {
    return {
      ideasUsed: (capturesRes.count ?? 0) + (createPostRes.count ?? 0),
      postsGenerated: postsRes.count ?? 0,
      ideasLimit: Infinity,
      postsLimit: Infinity,
      isPaid: true,
      isBeta: subRes.data?.is_beta ?? false,
      betaActive: true,
      betaExpired: false,
      hasAccess: true,
      plan: subRes.data?.plan === 'pro' ? 'pro' : 'starter',
      resetsOn: nextMonthReset(),
    }
  }

  const subStatus = subRes.data?.status ?? 'free'
  // The `plan` column can hold values outside our pricing tiers (e.g.
  // 'beta_testing'). Normalize to a known Plan so PLAN_LIMITS[plan] is never
  // undefined — indexing it with a raw string crashed the dashboard render.
  const plan: Plan = subRes.data?.plan === 'pro' ? 'pro' : 'starter'
  const isBeta = subRes.data?.is_beta ?? false
  const isPaid = subStatus === 'active' || subStatus === 'trialing'
  // Beta grants access only while the global beta window is open. After it
  // closes, a non-paying beta tester is "expired": blocked from new work (data
  // preserved) until they subscribe.
  const betaActive = isBeta && betaWindowOpen()
  const betaExpired = isBeta && !betaActive && !isPaid
  const hasAccess = betaActive || isPaid

  const planLimits = PLAN_LIMITS[plan]
  // Active beta testers get full, unmetered access for the duration of the beta.
  const ideasLimit = betaActive
    ? Infinity
    : hasAccess ? planLimits.ideasPerMonth : IDEAS_PER_MONTH
  const postsLimit = betaActive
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
    betaActive,
    betaExpired,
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
