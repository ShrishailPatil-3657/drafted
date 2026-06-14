import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { SavedIdeasList } from "@/components/drafted/ideas/saved-ideas-list"

export default async function IdeasPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  const { data: ideas } = await supabase
    .from("posts")
    .select("id, source_idea, content, angle, created_at")
    .eq("user_id", user.id)
    .eq("status", "idea")
    .order("created_at", { ascending: false })

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-28 pt-8 md:pb-12 lg:px-8">
      <header className="mb-6 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Ideas</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Ideas you saved. Pick one and turn it into a post.
          </p>
        </div>
      </header>

      <SavedIdeasList ideas={ideas ?? []} />
    </div>
  )
}
