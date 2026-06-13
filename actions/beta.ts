"use server"

import { createAdminClient } from "@/lib/supabase/admin"
import { createClient } from "@/lib/supabase/server"
import { Resend } from "resend"
import {
  betaWelcomeHtml,
  betaWelcomeText,
  betaInviteHtml,
  betaInviteText,
  endOfBetaHtml,
  endOfBetaText,
} from "@/lib/email/beta"

const ADMIN_USER_ID = process.env.ADMIN_USER_ID ?? ""
const BETA_END_DATE = process.env.BETA_END_DATE ?? ""
const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://draftedos.com"
const FOUNDER_EMAIL = process.env.FOUNDER_EMAIL ?? "lordsvp001@gmail.com"

/**
 * Server Actions are reachable as POST endpoints regardless of which page calls
 * them, so admin reads must gate themselves — the page-level guard is not
 * enough. Returns true only for the configured admin user.
 */
async function isAdmin(): Promise<boolean> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  return !!user && !!ADMIN_USER_ID && user.id === ADMIN_USER_ID
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  })
}

function betaDaysRemaining(): number {
  if (!BETA_END_DATE) return 7
  const end = new Date(BETA_END_DATE)
  const now = new Date()
  const diff = Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
  return Math.max(0, diff)
}

export async function trackBetaEvent(
  userId: string,
  eventType: "beta_signup" | "feedback_submitted" | "post_generated" | "login",
  metadata: Record<string, unknown> = {}
): Promise<void> {
  const admin = createAdminClient()
  await admin.from("beta_events").insert({ user_id: userId, event_type: eventType, metadata: metadata as import("@/types/supabase").Json })
}

export async function createBetaInvite(
  email?: string
): Promise<{ url: string; token: string } | { error: string }> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user || user.id !== ADMIN_USER_ID) return { error: "Unauthorized" }

  const admin = createAdminClient()
  const { data, error } = await admin
    .from("beta_invites")
    .insert({ email: email ?? null })
    .select("token")
    .single()

  if (error || !data) return { error: error?.message ?? "Failed to create invite" }

  return {
    token: data.token,
    url: `${APP_URL}/login?beta=${data.token}`,
  }
}

export async function validateAndUseBetaToken(
  token: string,
  userId: string,
  email?: string
): Promise<boolean> {
  const admin = createAdminClient()
  const { data: invite } = await admin
    .from("beta_invites")
    .select("id, used_at")
    .eq("token", token)
    .maybeSingle()

  if (!invite || invite.used_at) return false

  // Record who redeemed the invite. Generic admin-created links carry no email
  // until this point, so capture the redeemer's address here.
  const inviteUpdate: { used_at: string; email?: string } = {
    used_at: new Date().toISOString(),
  }
  if (email) inviteUpdate.email = email

  await admin
    .from("beta_invites")
    .update(inviteUpdate)
    .eq("id", invite.id)

  await admin
    .from("subscriptions")
    .update({ is_beta: true })
    .eq("user_id", userId)

  return true
}

export async function applyForBeta(
  formData: FormData
): Promise<{ error?: string; success?: true }> {
  const name = String(formData.get("name") ?? "").trim()
  const email = String(formData.get("email") ?? "").trim()
  const reason = String(formData.get("reason") ?? "").trim()

  if (!name || !email) return { error: "Name and email are required." }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return { error: "Enter a valid email address." }

  const admin = createAdminClient()
  const { error } = await admin
    .from("beta_applications")
    .insert({ name, email, reason: reason || null })

  if (error) return { error: "Something went wrong. Try again." }

  const resend = new Resend(process.env.RESEND_API_KEY)
  await resend.emails
    .send({
      from: "Drafted OS <hello@draftedos.com>",
      to: [FOUNDER_EMAIL],
      subject: `New beta application — ${name}`,
      html: `<p><strong>${name}</strong> (${email}) applied for beta access.</p>${reason ? `<p>Reason: ${reason}</p>` : ""}<p><a href="${APP_URL}/admin/beta">Review in admin →</a></p>`,
      text: `${name} (${email}) applied for beta access.${reason ? `\n\nReason: ${reason}` : ""}\n\nReview: ${APP_URL}/admin/beta`,
    })
    .catch(() => {})

  return { success: true }
}

export async function approveBetaApplication(
  applicationId: string
): Promise<{ error?: string; success?: true }> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user || user.id !== ADMIN_USER_ID) return { error: "Unauthorized" }

  const admin = createAdminClient()
  const { data: app } = await admin
    .from("beta_applications")
    .select("name, email")
    .eq("id", applicationId)
    .single()

  if (!app) return { error: "Application not found" }

  const { data: invite } = await admin
    .from("beta_invites")
    .insert({ email: app.email })
    .select("token")
    .single()

  if (!invite) return { error: "Failed to create invite token" }

  const inviteUrl = `${APP_URL}/login?beta=${invite.token}`

  await admin
    .from("beta_applications")
    .update({ status: "approved" })
    .eq("id", applicationId)

  const resend = new Resend(process.env.RESEND_API_KEY)
  const { error } = await resend.emails.send({
    from: "Drafted OS <hello@draftedos.com>",
    to: [app.email],
    replyTo: "contact@draftedos.com",
    subject: "You're approved. Here's your access to Drafted.",
    html: betaInviteHtml({ inviteUrl, name: app.name }),
    text: betaInviteText({ inviteUrl, name: app.name }),
  })

  if (error) return { error: "Failed to send invite email" }
  return { success: true }
}

export async function submitBetaFeedback(
  formData: FormData
): Promise<{ error?: string; success?: true }> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated" }

  const rating = Number(formData.get("rating"))
  const mostValuable = String(formData.get("most_valuable") ?? "").trim()
  const frustrating = String(formData.get("frustrating") ?? "").trim()
  const missingFeature = String(formData.get("missing_feature") ?? "").trim()
  const payLikelihood = Number(formData.get("pay_likelihood"))

  if (!rating || rating < 1 || rating > 5) return { error: "Rating is required." }
  if (!mostValuable) return { error: "Please tell us what was most valuable." }
  if (!payLikelihood || payLikelihood < 1 || payLikelihood > 10)
    return { error: "Pay likelihood is required." }

  const admin = createAdminClient()
  const { error } = await admin.from("beta_feedback").insert({
    user_id: user.id,
    rating,
    most_valuable: mostValuable,
    frustrating: frustrating || null,
    missing_feature: missingFeature || null,
    pay_likelihood: payLikelihood,
  })

  if (error) return { error: "Failed to save feedback. Try again." }

  await trackBetaEvent(user.id, "feedback_submitted", {
    rating,
    pay_likelihood: payLikelihood,
  })

  const { data: profile } = await admin
    .from("profiles")
    .select("full_name")
    .eq("id", user.id)
    .single()
  const name = profile?.full_name ?? user.email ?? "Unknown"

  const resend = new Resend(process.env.RESEND_API_KEY)
  await resend.emails
    .send({
      from: "Drafted OS <hello@draftedos.com>",
      to: [FOUNDER_EMAIL],
      subject: `Beta feedback from ${name} — ${rating}★, ${payLikelihood}/10`,
      html: `<p><strong>${name}</strong> submitted beta feedback.</p>
<p><strong>Rating:</strong> ${rating}/5 · <strong>Pay likelihood:</strong> ${payLikelihood}/10</p>
<p><strong>Most valuable:</strong><br/>${mostValuable}</p>
${frustrating ? `<p><strong>Frustrating:</strong><br/>${frustrating}</p>` : ""}
${missingFeature ? `<p><strong>Missing:</strong><br/>${missingFeature}</p>` : ""}
<p><a href="${APP_URL}/admin/beta">View all feedback →</a></p>`,
      text: `${name} submitted beta feedback.\nRating: ${rating}/5, Pay likelihood: ${payLikelihood}/10\n\nMost valuable: ${mostValuable}${frustrating ? `\n\nFrustrating: ${frustrating}` : ""}${missingFeature ? `\n\nMissing: ${missingFeature}` : ""}`,
    })
    .catch(() => {})

  return { success: true }
}

export async function sendBetaWelcomeEmail(
  email: string,
  name: string
): Promise<void> {
  const resend = new Resend(process.env.RESEND_API_KEY)
  const betaEndDate = BETA_END_DATE ? formatDate(BETA_END_DATE) : "the end of the week"
  await resend.emails
    .send({
      from: "Drafted OS <hello@draftedos.com>",
      to: [email],
      replyTo: "contact@draftedos.com",
      subject: "You're in. Here's what to do first.",
      html: betaWelcomeHtml({ name, betaEndDate }),
      text: betaWelcomeText({ name, betaEndDate }),
    })
    .catch(() => {})
}

export async function sendEndOfBetaEmail(
  userId: string
): Promise<{ error?: string; success?: true }> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user || user.id !== ADMIN_USER_ID) return { error: "Unauthorized" }

  const admin = createAdminClient()
  const { data: authUser } = await admin.auth.admin.getUserById(userId)
  const { data: profile } = await admin
    .from("profiles")
    .select("full_name")
    .eq("id", userId)
    .single()

  const email = authUser.user?.email
  if (!email) return { error: "User email not found" }

  const name = profile?.full_name ?? email.split("@")[0] ?? "there"
  const resend = new Resend(process.env.RESEND_API_KEY)

  await resend.emails.send({
    from: "Drafted OS <hello@draftedos.com>",
    to: [email],
    replyTo: "contact@draftedos.com",
    subject: "Your beta access ends soon — here's what's next",
    html: endOfBetaHtml({ name, pricingUrl: `${APP_URL}/pricing` }),
    text: endOfBetaText({ name, pricingUrl: `${APP_URL}/pricing` }),
  })

  return { success: true }
}

export async function getBetaDaysRemaining(): Promise<number> {
  return betaDaysRemaining()
}

export type BetaTester = {
  userId: string
  name: string
  email: string
  signedUpAt: string | null
  lastActiveAt: string | null
  postsGenerated: number
  feedbackSubmitted: boolean
  status: "active"
}

export async function getBetaTesters(): Promise<BetaTester[]> {
  if (!(await isAdmin())) return []
  const admin = createAdminClient()

  const { data: betaSubs } = await admin
    .from("subscriptions")
    .select("user_id")
    .eq("is_beta", true)

  if (!betaSubs?.length) return []
  const userIds = betaSubs.map((s) => s.user_id)

  const [
    { data: profiles },
    { data: postRows },
    { data: feedbackRows },
    { data: lastEvents },
    { data: authData },
    { data: signupEvents },
  ] = await Promise.all([
    admin.from("profiles").select("id, full_name").in("id", userIds),
    admin.from("posts").select("user_id").in("user_id", userIds),
    admin.from("beta_feedback").select("user_id").in("user_id", userIds),
    admin
      .from("beta_events")
      .select("user_id, created_at")
      .in("user_id", userIds)
      .order("created_at", { ascending: false }),
    admin.auth.admin.listUsers(),
    admin
      .from("beta_events")
      .select("user_id, created_at")
      .eq("event_type", "beta_signup")
      .in("user_id", userIds),
  ])

  const emailMap = new Map(
    (authData?.users ?? []).map((u) => [u.id, u.email ?? ""])
  )
  const profileMap = new Map(
    (profiles ?? []).map((p) => [p.id, p.full_name ?? ""])
  )
  const postCountMap = new Map<string, number>()
  for (const row of postRows ?? []) {
    postCountMap.set(row.user_id, (postCountMap.get(row.user_id) ?? 0) + 1)
  }
  const feedbackSet = new Set((feedbackRows ?? []).map((r) => r.user_id))
  const lastActiveMap = new Map<string, string>()
  for (const event of lastEvents ?? []) {
    if (!lastActiveMap.has(event.user_id!)) {
      lastActiveMap.set(event.user_id!, event.created_at)
    }
  }
  const signupMap = new Map(
    (signupEvents ?? []).map((e) => [e.user_id!, e.created_at])
  )

  return userIds.map((userId) => ({
    userId,
    name:
      profileMap.get(userId) ??
      emailMap.get(userId)?.split("@")[0] ??
      "Unknown",
    email: emailMap.get(userId) ?? "",
    signedUpAt: signupMap.get(userId) ?? null,
    lastActiveAt: lastActiveMap.get(userId) ?? null,
    postsGenerated: postCountMap.get(userId) ?? 0,
    feedbackSubmitted: feedbackSet.has(userId),
    status: "active" as const,
  }))
}

export type BetaFeedbackItem = {
  id: string
  userId: string
  userName: string
  rating: number
  mostValuable: string
  frustrating: string | null
  missingFeature: string | null
  payLikelihood: number
  submittedAt: string
}

export async function getBetaFeedback(): Promise<BetaFeedbackItem[]> {
  if (!(await isAdmin())) return []
  const admin = createAdminClient()
  const { data: rows } = await admin
    .from("beta_feedback")
    .select(
      "id, user_id, rating, most_valuable, frustrating, missing_feature, pay_likelihood, submitted_at"
    )
    .order("submitted_at", { ascending: false })

  if (!rows?.length) return []

  const userIds = [...new Set(rows.map((r) => r.user_id))]
  const { data: profiles } = await admin
    .from("profiles")
    .select("id, full_name")
    .in("id", userIds)
  const profileMap = new Map(
    (profiles ?? []).map((p) => [p.id, p.full_name ?? ""])
  )

  return rows.map((r) => ({
    id: r.id,
    userId: r.user_id,
    userName: profileMap.get(r.user_id) ?? "Unknown",
    rating: r.rating,
    mostValuable: r.most_valuable,
    frustrating: r.frustrating,
    missingFeature: r.missing_feature,
    payLikelihood: r.pay_likelihood,
    submittedAt: r.submitted_at,
  }))
}

export type BetaActivityEvent = {
  id: string
  userId: string | null
  userName: string
  eventType: string
  metadata: Record<string, unknown>
  createdAt: string
}

export async function getBetaActivityFeed(): Promise<BetaActivityEvent[]> {
  if (!(await isAdmin())) return []
  const admin = createAdminClient()
  const { data: events } = await admin
    .from("beta_events")
    .select("id, user_id, event_type, metadata, created_at")
    .order("created_at", { ascending: false })
    .limit(100)

  if (!events?.length) return []

  const userIds = [
    ...new Set(events.map((e) => e.user_id).filter(Boolean)),
  ] as string[]
  const { data: profiles } = await admin
    .from("profiles")
    .select("id, full_name")
    .in("id", userIds)
  const profileMap = new Map(
    (profiles ?? []).map((p) => [p.id, p.full_name ?? ""])
  )

  return events.map((e) => ({
    id: e.id,
    userId: e.user_id,
    userName: e.user_id
      ? (profileMap.get(e.user_id) ?? "Unknown")
      : "Anonymous",
    eventType: e.event_type,
    metadata: (e.metadata as Record<string, unknown>) ?? {},
    createdAt: e.created_at,
  }))
}

export async function getBetaApplications(): Promise<
  {
    id: string
    name: string
    email: string
    reason: string | null
    status: string
    appliedAt: string
  }[]
> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user || user.id !== ADMIN_USER_ID) return []

  const admin = createAdminClient()
  const { data } = await admin
    .from("beta_applications")
    .select("id, name, email, reason, status, applied_at")
    .order("applied_at", { ascending: false })

  return (data ?? []).map((r) => ({
    id: r.id,
    name: r.name,
    email: r.email,
    reason: r.reason,
    status: r.status,
    appliedAt: r.applied_at,
  }))
}

// ─── Repeatable reports: bug / feature / general feedback ───────────────────────

export type BetaReportType = "bug" | "feature" | "feedback"

/**
 * Lightweight, repeatable feedback. Unlike the structured survey, a tester can
 * submit these as many times as they want — a bug today, a feature request
 * tomorrow.
 */
export async function submitBetaReport(input: {
  type: BetaReportType
  message: string
}): Promise<{ error?: string; success?: true }> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated" }

  const type = input.type
  const message = input.message.trim()
  if (!["bug", "feature", "feedback"].includes(type)) return { error: "Pick a type." }
  if (!message) return { error: "Add a message first." }
  if (message.length > 2000) return { error: "Keep it under 2000 characters." }

  const admin = createAdminClient()
  const { error } = await admin
    .from("beta_reports")
    .insert({ user_id: user.id, type, message })
  if (error) return { error: "Something went wrong. Try again." }

  const { data: profile } = await admin
    .from("profiles")
    .select("full_name")
    .eq("id", user.id)
    .single()
  const name = profile?.full_name ?? user.email ?? "A beta tester"
  const typeLabel = type === "bug" ? "bug report" : type === "feature" ? "feature request" : "feedback"

  const resend = new Resend(process.env.RESEND_API_KEY)
  await resend.emails
    .send({
      from: "Drafted OS <hello@draftedos.com>",
      to: [FOUNDER_EMAIL],
      subject: `New beta ${type} — ${name}`,
      html: `<p><strong>${name}</strong> submitted a ${typeLabel}.</p><p>${message.replace(/\n/g, "<br/>")}</p><p><a href="${APP_URL}/admin/beta">View in admin →</a></p>`,
      text: `${name} submitted a ${typeLabel}.\n\n${message}\n\nView: ${APP_URL}/admin/beta`,
    })
    .catch(() => {})

  return { success: true }
}

export type BetaReportItem = {
  id: string
  userId: string
  userName: string
  type: BetaReportType
  message: string
  createdAt: string
}

export async function getBetaReports(): Promise<BetaReportItem[]> {
  if (!(await isAdmin())) return []
  const admin = createAdminClient()
  const { data: rows } = await admin
    .from("beta_reports")
    .select("id, user_id, type, message, created_at")
    .order("created_at", { ascending: false })

  if (!rows?.length) return []

  const userIds = [...new Set(rows.map((r) => r.user_id))]
  const { data: profiles } = await admin
    .from("profiles")
    .select("id, full_name")
    .in("id", userIds)
  const profileMap = new Map((profiles ?? []).map((p) => [p.id, p.full_name ?? ""]))

  return rows.map((r) => ({
    id: r.id,
    userId: r.user_id,
    userName: profileMap.get(r.user_id) || "Unknown",
    type: r.type as BetaReportType,
    message: r.message,
    createdAt: r.created_at,
  }))
}
