import { NextResponse, type NextRequest } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { createAdminClient } from "@/lib/supabase/admin"

/**
 * Session activity tracking for admin analytics. The client opens a session on
 * mount (`start`), pings while the tab is visible (`heartbeat`), and closes it
 * on unload (`end`, via navigator.sendBeacon). Time spent is derived later as
 * sum(coalesce(ended_at, last_heartbeat_at) - started_at) per user.
 *
 * Writes go through the service-role client because user_sessions / profiles
 * activity columns have no public RLS policy. Ownership is enforced here: the
 * authenticated user can only touch their own session row.
 */
export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  let body: { action?: string; sessionId?: string }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }

  const admin = createAdminClient()
  const now = new Date().toISOString()

  switch (body.action) {
    case "start": {
      const { data, error } = await admin
        .from("user_sessions")
        .insert({ user_id: user.id })
        .select("id")
        .single()
      if (error || !data) {
        return NextResponse.json({ error: "Failed to start session" }, { status: 500 })
      }
      await admin.from("profiles").update({ last_seen_at: now }).eq("id", user.id)
      return NextResponse.json({ sessionId: data.id })
    }

    case "heartbeat": {
      if (!body.sessionId) {
        return NextResponse.json({ error: "Missing sessionId" }, { status: 400 })
      }
      await admin
        .from("user_sessions")
        .update({ last_heartbeat_at: now })
        .eq("id", body.sessionId)
        .eq("user_id", user.id)
      await admin.from("profiles").update({ last_seen_at: now }).eq("id", user.id)
      return NextResponse.json({ ok: true })
    }

    case "end": {
      if (!body.sessionId) {
        return NextResponse.json({ error: "Missing sessionId" }, { status: 400 })
      }
      await admin
        .from("user_sessions")
        .update({ ended_at: now, last_heartbeat_at: now })
        .eq("id", body.sessionId)
        .eq("user_id", user.id)
      await admin.from("profiles").update({ last_seen_at: now }).eq("id", user.id)
      return NextResponse.json({ ok: true })
    }

    default:
      return NextResponse.json({ error: "Unknown action" }, { status: 400 })
  }
}
