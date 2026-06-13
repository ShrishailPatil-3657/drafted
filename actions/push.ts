"use server"

import { cookies, headers } from "next/headers"
import { createClient } from "@/lib/supabase/server"

type ActionResult =
  | { success: true }
  | { success: false; error: string }

type SubscriptionInput = {
  endpoint: string
  keys: { p256dh: string; auth: string }
}

/**
 * Store (or refresh) a browser's push subscription for the current user. RLS
 * scopes the row to the caller; we upsert on `endpoint` so re-subscribing the
 * same device doesn't pile up duplicates.
 */
export async function savePushSubscription(
  sub: SubscriptionInput
): Promise<ActionResult> {
  await cookies()
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { success: false, error: "Not authenticated" }

  if (!sub?.endpoint || !sub.keys?.p256dh || !sub.keys?.auth) {
    return { success: false, error: "Invalid subscription" }
  }

  const userAgent = (await headers()).get("user-agent")

  const { error } = await supabase.from("push_subscriptions").upsert(
    {
      user_id: user.id,
      endpoint: sub.endpoint,
      p256dh: sub.keys.p256dh,
      auth: sub.keys.auth,
      user_agent: userAgent,
      last_used_at: new Date().toISOString(),
    },
    { onConflict: "endpoint" }
  )

  if (error) {
    console.error("[savePushSubscription]", error)
    return { success: false, error: "Could not save subscription" }
  }
  return { success: true }
}

/** Remove a device's subscription (on unsubscribe / permission revoke). */
export async function removePushSubscription(
  endpoint: string
): Promise<ActionResult> {
  await cookies()
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { success: false, error: "Not authenticated" }

  const { error } = await supabase
    .from("push_subscriptions")
    .delete()
    .eq("endpoint", endpoint)

  if (error) {
    console.error("[removePushSubscription]", error)
    return { success: false, error: "Could not remove subscription" }
  }
  return { success: true }
}
