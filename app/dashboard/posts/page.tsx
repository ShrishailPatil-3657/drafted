import { redirect } from "next/navigation"
import type { PostMention } from "@/actions/posts"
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

  const [{ data: posts }, { data: captures }, linkedin, { data: profile }, { data: voice }, { data: analytics }] = await Promise.all([
    supabase
      .from("posts")
      .select(
        "id, content, status, angle, source_idea, capture_id, scheduled_for, published_at, linkedin_post_urn, media_url, media_type, mentions, created_at, updated_at"
      )
      .eq("user_id", user.id)
      .neq("status", "idea")
      .order("updated_at", { ascending: false }),
    supabase
      .from("captures")
      .select("id, raw_text, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    getLinkedInConnection(user.id),
    supabase.from("profiles").select("full_name, avatar_url").eq("id", user.id).single(),
    supabase.from("voice_profiles").select("answers").eq("user_id", user.id).maybeSingle(),
    supabase.from("post_analytics").select("post_id, recognition_score").eq("user_id", user.id),
  ])

  // Merge the real, stored voice score onto each post (the create flow and the
  // background generator both write post_analytics.recognition_score).
  const scoreByPost = new Map((analytics ?? []).map((a) => [a.post_id, a.recognition_score]))
  const postsWithScore = (posts ?? []).map((p) => ({
    ...p,
    mentions: (p.mentions as PostMention[] | null) ?? null,
    recognition_score: scoreByPost.get(p.id) ?? null,
  }))

  const answers = voice?.answers as Record<string, Record<string, string>> | null
  const role = answers?.step0?.role ?? ""
  const company = answers?.step0?.company ?? ""
  const headline = [role, company].filter(Boolean).join(" at ") || "Founder"

  const userProfile = {
    name: linkedin.name ?? profile?.full_name ?? "You",
    avatarUrl: linkedin.picture ?? profile?.avatar_url ?? null,
    headline,
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-28 pt-8 md:pb-12 lg:px-8">
      <header className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">Posts</h1>
        <NewPostButton />
      </header>

      <PostsLibrary
        posts={postsWithScore}
        captures={captures ?? []}
        linkedinConnected={linkedin.connected && !linkedin.expired}
        initialTab={tab ?? "all"}
        userProfile={userProfile}
      />
    </div>
  )
}
