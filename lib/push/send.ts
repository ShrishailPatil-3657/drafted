import "server-only"
import webpush from "web-push"
import { createAdminClient } from "@/lib/supabase/admin"

/** What the service worker's `push` handler expects in `event.data.json()`. */
export type PushPayload = {
  title: string
  body: string
  url: string
}

let configured = false

/**
 * Lazily wire VAPID details. Returns false if keys aren't set so callers can
 * skip silently — push is a nice-to-have, never a hard dependency.
 */
function ensureConfigured(): boolean {
  if (configured) return true
  const publicKey = process.env.VAPID_PUBLIC_KEY
  const privateKey = process.env.VAPID_PRIVATE_KEY
  const subject = process.env.VAPID_SUBJECT
  if (!publicKey || !privateKey || !subject) {
    // Loud on purpose: a missing var in the running environment (e.g. set for
    // Production but not Preview) is otherwise an invisible no-op.
    console.warn(
      "[push] VAPID not configured — skipping send. Missing:",
      [
        !publicKey && "VAPID_PUBLIC_KEY",
        !privateKey && "VAPID_PRIVATE_KEY",
        !subject && "VAPID_SUBJECT",
      ]
        .filter(Boolean)
        .join(", ")
    )
    return false
  }
  try {
    webpush.setVapidDetails(subject, publicKey, privateKey)
  } catch (err) {
    // e.g. VAPID_SUBJECT not a mailto:/https: URL — surface it instead of swallowing.
    console.error("[push] setVapidDetails failed:", err)
    return false
  }
  configured = true
  return true
}

/**
 * Send a web-push to every device a user has registered. Runs server-side only
 * (typically inside `after()` so it never blocks a response). Prunes stale
 * subscriptions when the push service reports them gone (404/410).
 */
export async function sendPushToUser(
  userId: string,
  payload: PushPayload
): Promise<void> {
  if (!ensureConfigured()) return

  const admin = createAdminClient()
  const { data: subs } = await admin
    .from("push_subscriptions")
    .select("endpoint, p256dh, auth")
    .eq("user_id", userId)

  if (!subs?.length) return

  const body = JSON.stringify(payload)
  await Promise.all(
    subs.map(async (sub) => {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          body
        )
        await admin
          .from("push_subscriptions")
          .update({ last_used_at: new Date().toISOString() })
          .eq("endpoint", sub.endpoint)
      } catch (err) {
        const statusCode =
          err && typeof err === "object" && "statusCode" in err
            ? (err as { statusCode?: number }).statusCode
            : undefined
        if (statusCode === 404 || statusCode === 410) {
          // Subscription is dead — drop it so we stop trying.
          await admin.from("push_subscriptions").delete().eq("endpoint", sub.endpoint)
        } else {
          console.error("[sendPushToUser]", statusCode ?? err)
        }
      }
    })
  )
}
