"use server"

import { createAdminClient } from "@/lib/supabase/admin"
import { requireAdmin } from "@/lib/auth/is-admin"
import type {
  AdminOverview,
  AdminUserRow,
  AdminUserDetail,
} from "@/lib/admin/types"

// At MVP scale (tens of users) we load full tables and aggregate in JS rather
// than running per-user count queries. Revisit if the user base grows large.

function sessionDurationMs(s: {
  started_at: string
  last_heartbeat_at: string
  ended_at: string | null
}): number {
  const start = new Date(s.started_at).getTime()
  const end = new Date(s.ended_at ?? s.last_heartbeat_at).getTime()
  return Math.max(0, end - start)
}

function isPaidStatus(status: string | null | undefined): boolean {
  return status === "active" || status === "trialing"
}

/** Map of user_id → email/created/last_sign_in from the auth schema. */
async function loadAuthUsers(): Promise<
  Map<string, { email: string; createdAt: string | null; lastSignInAt: string | null }>
> {
  const admin = createAdminClient()
  const map = new Map<
    string,
    { email: string; createdAt: string | null; lastSignInAt: string | null }
  >()
  // Single page covers MVP scale; bump perPage / loop if the base grows.
  const { data } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 })
  for (const u of data?.users ?? []) {
    map.set(u.id, {
      email: u.email ?? "",
      createdAt: u.created_at ?? null,
      lastSignInAt: u.last_sign_in_at ?? null,
    })
  }
  return map
}

export async function getAdminOverview(): Promise<AdminOverview> {
  await requireAdmin()
  const admin = createAdminClient()

  const [profilesRes, subsRes, postsRes, linkedinRes, authUsers] =
    await Promise.all([
      admin.from("profiles").select("id, is_admin, last_seen_at"),
      admin.from("subscriptions").select("user_id, is_beta, status"),
      admin.from("posts").select("user_id, status, linkedin_post_urn"),
      admin.from("linkedin_connections").select("user_id, expires_at"),
      loadAuthUsers(),
    ])

  const profiles = profilesRes.data ?? []
  const subs = subsRes.data ?? []
  const posts = postsRes.data ?? []
  const linkedin = linkedinRes.data ?? []

  const now = Date.now()
  const dayMs = 24 * 60 * 60 * 1000
  const startOfToday = new Date()
  startOfToday.setHours(0, 0, 0, 0)

  const activeToday = profiles.filter(
    (p) => p.last_seen_at && new Date(p.last_seen_at).getTime() >= startOfToday.getTime()
  ).length
  const activeLast7d = profiles.filter(
    (p) => p.last_seen_at && now - new Date(p.last_seen_at).getTime() <= 7 * dayMs
  ).length

  const linkedinConnected = linkedin.filter(
    (c) => !c.expires_at || new Date(c.expires_at).getTime() > now
  ).length

  const publishedUserIds = new Set(
    posts.filter((p) => p.linkedin_post_urn).map((p) => p.user_id)
  )
  const postsPublished = posts.filter((p) => p.linkedin_post_urn).length

  return {
    totalUsers: profiles.length || authUsers.size,
    activeToday,
    activeLast7d,
    linkedinConnected,
    publishedToLinkedin: publishedUserIds.size,
    postsGenerated: posts.length,
    postsPublished,
    betaUsers: subs.filter((s) => s.is_beta).length,
    paidUsers: subs.filter((s) => isPaidStatus(s.status)).length,
    adminUsers: profiles.filter((p) => p.is_admin).length,
  }
}

export async function getAdminUserList(): Promise<AdminUserRow[]> {
  await requireAdmin()
  const admin = createAdminClient()

  const [profilesRes, subsRes, postsRes, linkedinRes, sessionsRes, authUsers] =
    await Promise.all([
      admin
        .from("profiles")
        .select("id, full_name, is_admin, last_seen_at, onboarding_completed"),
      admin.from("subscriptions").select("user_id, plan, is_beta, status"),
      admin.from("posts").select("user_id, linkedin_post_urn"),
      admin.from("linkedin_connections").select("user_id, expires_at"),
      admin
        .from("user_sessions")
        .select("user_id, started_at, last_heartbeat_at, ended_at"),
      loadAuthUsers(),
    ])

  const subsByUser = new Map(
    (subsRes.data ?? []).map((s) => [s.user_id, s])
  )
  const now = Date.now()
  const connectedByUser = new Map<string, boolean>()
  for (const c of linkedinRes.data ?? []) {
    if (!c.expires_at || new Date(c.expires_at).getTime() > now) {
      connectedByUser.set(c.user_id, true)
    }
  }

  const postsGenByUser = new Map<string, number>()
  const postsPubByUser = new Map<string, number>()
  for (const p of postsRes.data ?? []) {
    postsGenByUser.set(p.user_id, (postsGenByUser.get(p.user_id) ?? 0) + 1)
    if (p.linkedin_post_urn) {
      postsPubByUser.set(p.user_id, (postsPubByUser.get(p.user_id) ?? 0) + 1)
    }
  }

  const timeByUser = new Map<string, number>()
  for (const s of sessionsRes.data ?? []) {
    timeByUser.set(s.user_id, (timeByUser.get(s.user_id) ?? 0) + sessionDurationMs(s))
  }

  return (profilesRes.data ?? []).map((p) => {
    const sub = subsByUser.get(p.id)
    const auth = authUsers.get(p.id)
    return {
      id: p.id,
      email: auth?.email ?? "",
      name: p.full_name,
      signupAt: auth?.createdAt ?? null,
      plan: sub?.plan === "pro" ? "pro" : "starter",
      isBeta: sub?.is_beta ?? false,
      isPaid: isPaidStatus(sub?.status),
      isAdmin: p.is_admin,
      onboardingCompleted: p.onboarding_completed,
      postsGenerated: postsGenByUser.get(p.id) ?? 0,
      postsPublishedToLinkedin: postsPubByUser.get(p.id) ?? 0,
      linkedinConnected: connectedByUser.get(p.id) ?? false,
      lastSeenAt: p.last_seen_at,
      lastSignInAt: auth?.lastSignInAt ?? null,
      timeSpentMs: timeByUser.get(p.id) ?? 0,
    }
  })
}

export async function getAdminUserDetail(
  userId: string
): Promise<AdminUserDetail | null> {
  await requireAdmin()
  const admin = createAdminClient()

  const [profileRes, subRes, postsRes, linkedinRes, eventsRes, sessionsRes, authUsers] =
    await Promise.all([
      admin
        .from("profiles")
        .select("id, full_name, is_admin, last_seen_at, onboarding_completed")
        .eq("id", userId)
        .maybeSingle(),
      admin
        .from("subscriptions")
        .select("plan, is_beta, status")
        .eq("user_id", userId)
        .maybeSingle(),
      admin
        .from("posts")
        .select("id, status, linkedin_post_urn, created_at, published_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false }),
      admin
        .from("linkedin_connections")
        .select("expires_at, connected_at, name")
        .eq("user_id", userId)
        .maybeSingle(),
      admin
        .from("user_events")
        .select("event_type, created_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(100),
      admin
        .from("user_sessions")
        .select("started_at, last_heartbeat_at, ended_at")
        .eq("user_id", userId)
        .order("started_at", { ascending: false })
        .limit(100),
      loadAuthUsers(),
    ])

  const profile = profileRes.data
  if (!profile) return null

  const sub = subRes.data
  const auth = authUsers.get(userId)
  const now = Date.now()
  const posts = postsRes.data ?? []
  const sessions = sessionsRes.data ?? []
  const linkedinRow = linkedinRes.data
  const connected =
    !!linkedinRow && (!linkedinRow.expires_at || new Date(linkedinRow.expires_at).getTime() > now)

  const timeSpentMs = sessions.reduce((sum, s) => sum + sessionDurationMs(s), 0)

  return {
    user: {
      id: profile.id,
      email: auth?.email ?? "",
      name: profile.full_name,
      signupAt: auth?.createdAt ?? null,
      plan: sub?.plan === "pro" ? "pro" : "starter",
      isBeta: sub?.is_beta ?? false,
      isPaid: isPaidStatus(sub?.status),
      isAdmin: profile.is_admin,
      onboardingCompleted: profile.onboarding_completed,
      postsGenerated: posts.length,
      postsPublishedToLinkedin: posts.filter((p) => p.linkedin_post_urn).length,
      linkedinConnected: connected,
      lastSeenAt: profile.last_seen_at,
      lastSignInAt: auth?.lastSignInAt ?? null,
      timeSpentMs,
    },
    events: (eventsRes.data ?? []).map((e) => ({
      eventType: e.event_type,
      createdAt: e.created_at,
    })),
    sessions: sessions.map((s) => ({
      startedAt: s.started_at,
      lastHeartbeatAt: s.last_heartbeat_at,
      endedAt: s.ended_at,
      durationMs: sessionDurationMs(s),
    })),
    posts: posts.map((p) => ({
      id: p.id,
      status: p.status,
      publishedToLinkedin: !!p.linkedin_post_urn,
      createdAt: p.created_at,
      publishedAt: p.published_at,
    })),
    linkedin: linkedinRow
      ? {
          connected,
          connectedAt: linkedinRow.connected_at,
          expiresAt: linkedinRow.expires_at,
          name: linkedinRow.name,
        }
      : null,
  }
}

/** Toggle a user's admin flag. Used from the admin user detail page. */
export async function setUserAdmin(
  userId: string,
  isAdmin: boolean
): Promise<{ error?: string; success?: true }> {
  await requireAdmin()
  const admin = createAdminClient()
  const { error } = await admin
    .from("profiles")
    .update({ is_admin: isAdmin })
    .eq("id", userId)
  if (error) return { error: error.message }
  return { success: true }
}
