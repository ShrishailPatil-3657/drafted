import { redirect } from "next/navigation"
import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { createClient } from "@/lib/supabase/server"
import { getLinkedInConnection } from "@/lib/linkedin/connection"
import { ReviewQueue } from "@/components/drafted/review/review-queue"

/**
 * The harvest screen. Posts generated from captured thoughts land here as
 * `status = 'review'`, grouped by the thought they came from. Approve &
 * schedule, edit, or reject.
 */
export default async function ReviewPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  const [{ data: captures }, { data: posts }, linkedin] = await Promise.all([
    supabase
      .from("captures")
      .select("id, raw_text, source, status, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("posts")
      .select("id, content, angle, source_idea, capture_id, created_at")
      .eq("user_id", user.id)
      .eq("status", "review")
      .order("created_at", { ascending: true }),
    getLinkedInConnection(user.id),
  ])

  const hasAnything = (captures?.length ?? 0) > 0 || (posts?.length ?? 0) > 0

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-28 pt-8 md:pb-12 lg:px-8">
      <header className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">Review</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Posts we drafted from your thoughts. Approve the ones that sound like you.
        </p>
      </header>

      {hasAnything ? (
        <ReviewQueue
          captures={captures ?? []}
          posts={posts ?? []}
          linkedinConnected={linkedin.connected && !linkedin.expired}
        />
      ) : (
        <div className="rounded-2xl border border-border bg-card/40 p-8 text-center">
          <p className="text-base font-semibold">Nothing to review yet.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Drop a thought and your posts will show up here.
          </p>
          <Link
            href="/dashboard"
            className="mt-4 inline-flex items-center gap-2 rounded-full bg-foreground px-4 py-2.5 text-sm font-semibold text-background transition-transform active:scale-95"
          >
            Drop a thought
            <ArrowRight className="size-4" />
          </Link>
        </div>
      )}
    </div>
  )
}
