import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { getLinkedInConnection } from "@/lib/linkedin/connection"
import { PostsLibrary } from "@/components/drafted/posts/posts-library"
import { NewPostButton } from "@/components/drafted/posts/new-post-button"

export default async function PostsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>
}) {
  const { tab } = await searchParams

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  const [{ data: posts }, linkedin] = await Promise.all([
    supabase
      .from("posts")
      .select(
        "id, content, status, angle, source_idea, capture_id, scheduled_for, published_at, linkedin_post_urn, created_at, updated_at"
      )
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false }),
    getLinkedInConnection(user.id),
  ])

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-28 pt-8 md:pb-12 lg:px-8">
      <header className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">Posts</h1>
        <NewPostButton />
      </header>

      <PostsLibrary
        posts={posts ?? []}
        linkedinConnected={linkedin.connected && !linkedin.expired}
        initialTab={tab ?? "all"}
      />
    </div>
  )
}
