import { redirect } from "next/navigation"
import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { createClient } from "@/lib/supabase/server"
import { getLinkedInConnection } from "@/lib/linkedin/connection"
import { PostsLibrary } from "@/components/drafted/posts/posts-library"

/**
 * My Posts — the founder's full library across every status. Filter by tab,
 * then edit, schedule, publish, rework, or delete any post.
 */
export default async function PostsPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  const [{ data: posts }, linkedin] = await Promise.all([
    supabase
      .from("posts")
      .select(
        "id, content, status, angle, source_idea, scheduled_for, published_at, linkedin_post_urn, created_at, updated_at"
      )
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false }),
    getLinkedInConnection(user.id),
  ])

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-28 pt-8 md:pb-12 lg:px-8">
      <header className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">My Posts</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Everything you&rsquo;ve drafted, scheduled, and shipped — in one place.
        </p>
      </header>

      {posts && posts.length > 0 ? (
        <PostsLibrary
          posts={posts}
          linkedinConnected={linkedin.connected && !linkedin.expired}
        />
      ) : (
        <div className="rounded-2xl border border-border bg-card/40 p-8 text-center">
          <p className="text-base font-semibold">No posts yet.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Drop a thought or write one and it&rsquo;ll show up here.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-full bg-foreground px-4 py-2.5 text-sm font-semibold text-background transition-transform active:scale-95"
            >
              Drop a thought
              <ArrowRight className="size-4" />
            </Link>
            <Link
              href="/dashboard/create"
              className="inline-flex items-center rounded-full border border-border px-4 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              Write one
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}
