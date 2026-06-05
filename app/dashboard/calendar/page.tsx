import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { getLinkedInConnection } from "@/lib/linkedin/connection"
import { CalendarBoard } from "@/components/drafted/calendar/calendar-board"

/**
 * Calendar — the founder's publishing schedule. Scheduled, published, and
 * failed posts land on their days; drafts can be dropped onto a day to queue
 * them. The pg_cron worker publishes scheduled posts when their time comes.
 */
export default async function CalendarPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  const [{ data: dated }, { data: drafts }, linkedin] = await Promise.all([
    supabase
      .from("posts")
      .select(
        "id, content, status, angle, scheduled_for, published_at, linkedin_post_urn, publish_error, created_at"
      )
      .eq("user_id", user.id)
      .in("status", ["scheduled", "publishing", "published", "failed"])
      .order("scheduled_for", { ascending: true }),
    supabase
      .from("posts")
      .select("id, content, status, angle")
      .eq("user_id", user.id)
      .in("status", ["draft", "review"])
      .order("updated_at", { ascending: false }),
    getLinkedInConnection(user.id),
  ])

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-28 pt-8 md:pb-12 lg:px-8">
      <header className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">Calendar</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          What&rsquo;s queued, what&rsquo;s shipped. Drop a draft on a day to schedule it.
        </p>
      </header>

      <CalendarBoard
        posts={dated ?? []}
        schedulable={drafts ?? []}
        linkedinConnected={linkedin.connected && !linkedin.expired}
      />
    </div>
  )
}
