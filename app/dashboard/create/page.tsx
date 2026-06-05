import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { getLinkedInConnection } from "@/lib/linkedin/connection"
import { getSubscriptionStatus } from "@/actions/stripe"
import { CreatePostFlow } from "@/components/drafted/create/create-post-flow"
import { UpgradeGate } from "@/components/drafted/upgrade-gate"
import { FREE_POST_LIMIT } from "@/lib/payments/client"
import type { GeneratedVoiceProfile } from "@/types/voice"

export default async function CreatePostPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  const [{ data: profile }, { data: voice }, connection, subscription] = await Promise.all([
    supabase.from("profiles").select("full_name, avatar_url").eq("id", user.id).single(),
    supabase.from("voice_profiles").select("generated_profile").eq("user_id", user.id).maybeSingle(),
    getLinkedInConnection(user.id),
    getSubscriptionStatus(),
  ])

  if (subscription?.isOverLimit) {
    return <UpgradeGate postsGenerated={subscription.postsGenerated} limit={FREE_POST_LIMIT} />
  }

  const vp = voice?.generated_profile as GeneratedVoiceProfile | null
  const headline = vp?.founder?.role
    ? `${vp.founder.role}${vp.company?.name ? ` at ${vp.company.name}` : ""}`
    : "Founder"

  // Prefer LinkedIn's authoritative name + photo when available — that's what
  // the preview should look like from the reader's side.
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
    />
  )
}
