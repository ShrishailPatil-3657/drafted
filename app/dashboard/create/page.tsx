import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { getLinkedInConnection } from "@/lib/linkedin/connection"
import { CreatePostFlow } from "@/components/drafted/create/create-post-flow"
import { getMonthlyUsage } from "@/lib/usage"
import type { GeneratedVoiceProfile } from "@/types/voice"

export default async function CreatePostPage({
  searchParams,
}: {
  searchParams: Promise<{ idea?: string; angle?: string }>
}) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  const { idea: initialIdea, angle: initialAngle } = await searchParams

  const [{ data: profile }, { data: voice }, connection, usage] = await Promise.all([
    supabase.from("profiles").select("full_name, avatar_url").eq("id", user.id).single(),
    supabase.from("voice_profiles").select("generated_profile").eq("user_id", user.id).maybeSingle(),
    getLinkedInConnection(user.id),
    getMonthlyUsage(supabase, user.id, user.email),
  ])

  const vp = voice?.generated_profile as GeneratedVoiceProfile | null
  const headline = vp?.founder?.role
    ? `${vp.founder.role}${vp.company?.name ? ` at ${vp.company.name}` : ""}`
    : "Founder"

  const displayName =
    connection.name ?? profile?.full_name ?? user.email?.split("@")[0] ?? "You"
  const avatarUrl = connection.picture ?? profile?.avatar_url ?? null

  return (
    <CreatePostFlow
      author={{
        name: displayName,
        headline,
        avatarUrl,
      }}
      linkedinConnected={connection.connected}
      hasVoiceProfile={Boolean(vp)}
      usage={usage}
      initialIdea={initialIdea}
      initialAngle={initialAngle}
    />
  )
}
