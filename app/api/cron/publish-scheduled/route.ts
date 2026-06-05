import { NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { publishStoredPost } from "@/lib/linkedin/publish-post"

export const dynamic = "force-dynamic"
export const maxDuration = 60

const MAX_ATTEMPTS = 3
const BATCH = 25

/** Timing-safe-ish bearer check against CRON_SECRET. */
function authorized(req: Request): boolean {
  const secret = process.env.CRON_SECRET
  if (!secret) return false
  const header = req.headers.get("authorization") ?? ""
  const expected = `Bearer ${secret}`
  if (header.length !== expected.length) return false
  let diff = 0
  for (let i = 0; i < header.length; i++) diff |= header.charCodeAt(i) ^ expected.charCodeAt(i)
  return diff === 0
}

/**
 * Scheduled-publish worker. Hit every minute by Supabase pg_cron (pg_net). Finds
 * posts whose time has come, claims each one atomically so overlapping ticks
 * can't double-publish, then ships it via the shared `publishStoredPost` core.
 * Failures retry up to MAX_ATTEMPTS, then land in `failed` with the error.
 */
export async function POST(req: Request) {
  if (!authorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const admin = createAdminClient()
  const nowIso = new Date().toISOString()

  const { data: due, error } = await admin
    .from("posts")
    .select("id, user_id, content, publish_attempts")
    .eq("status", "scheduled")
    .lte("scheduled_for", nowIso)
    .order("scheduled_for", { ascending: true })
    .limit(BATCH)

  if (error) {
    console.error("[cron/publish-scheduled] query", error)
    return NextResponse.json({ error: "Query failed" }, { status: 500 })
  }

  let published = 0
  let failed = 0
  let processed = 0

  for (const post of due ?? []) {
    // Atomic claim: only one worker can flip scheduled -> publishing.
    const { data: claimed } = await admin
      .from("posts")
      .update({ status: "publishing" })
      .eq("id", post.id)
      .eq("status", "scheduled")
      .select("id")
      .maybeSingle()
    if (!claimed) continue // another tick already took it

    processed++
    const result = await publishStoredPost({
      userId: post.user_id,
      postId: post.id,
      content: post.content,
    })

    if (result.ok) {
      published++
      continue
    }

    const attempts = (post.publish_attempts ?? 0) + 1
    const giveUp = attempts >= MAX_ATTEMPTS
    if (giveUp) failed++
    await admin
      .from("posts")
      .update({
        status: giveUp ? "failed" : "scheduled",
        publish_attempts: attempts,
        publish_error: result.error,
      })
      .eq("id", post.id)
  }

  return NextResponse.json({ processed, published, failed })
}
