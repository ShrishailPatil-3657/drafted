import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { getLinkedInConnection } from "@/lib/linkedin/connection"
import { CreatePostFlow } from "@/components/drafted/create/create-post-flow"
import type { GeneratedVoiceProfile } from "@/types/voice"

export default async function CreatePostPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  const [{ data: profile }, { data: voice }, connection] = await Promise.all([
    supabase.from("profiles").select("full_name, avatar_url").eq("id", user.id).single(),
    supabase.from("voice_profiles").select("generated_profile").eq("user_id", user.id).maybeSingle(),
    getLinkedInConnection(user.id),
  ])

  const vp = voice?.generated_profile as GeneratedVoiceProfile | null
  const headline = vp?.founder?.role
    ? `${vp.founder.role}${vp.company?.name ? ` at ${vp.company.name}` : ""}`
    : "Founder"

  return (
    <CreatePostFlow
      author={{
        name: profile?.full_name ?? user.email?.split("@")[0] ?? "You",
        headline,
        avatarUrl: profile?.avatar_url,
      }}
      linkedinConnected={connection.connected}
      hasVoiceProfile={Boolean(vp)}
    />
  )
}
