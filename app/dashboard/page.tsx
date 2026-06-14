import { Suspense } from "react"
import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { getCurrentUser, getProfile } from "@/lib/auth/current-user"
import { LinkedInNotice } from "@/components/drafted/dashboard/linkedin-notice"
import { DashboardLive } from "@/components/drafted/dashboard/dashboard-live"
import { getLinkedInConnection } from "@/lib/linkedin/connection"
import {
  getContentHealthMetrics,
  getRecentPublishedPosts,
  getVoiceAccuracy,
} from "@/lib/dashboard/mock-data"
import { getMonthlyUsage } from "@/lib/usage"
import type { PostLite } from "@/lib/dashboard/derive"

export default async function Page() {
  const supabase = await createClient()
  const user = await getCurrentUser()
  if (!user) redirect("/login")

  const profile = await getProfile()
  const name = profile?.full_name?.split(" ")[0] ?? user.email?.split("@")[0] ?? "there"

  const [posts, linkedinConnection, usage] = await Promise.all([
    supabase
      .from("posts")
      .select("id, content, source_idea, angle, status, scheduled_for, published_at, created_at, linkedin_post_urn, quality_signal, capture_id")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .then((r) => (r.data ?? []) as PostLite[]),
    getLinkedInConnection(user.id),
    getMonthlyUsage(supabase, user.id, user.email),
  ])

  // Derived from the single posts fetch above (no extra queries).
  const voiceAccuracy = getVoiceAccuracy(posts)
  const recentPublishedPosts = getRecentPublishedPosts(posts)
  const contentHealthMetrics = await getContentHealthMetrics(supabase, user.id, posts)

  return (
    <>
      <Suspense fallback={null}>
        <LinkedInNotice />
      </Suspense>
      <DashboardLive
        userId={user.id}
        name={name}
        initialPosts={posts}
        linkedinConnected={linkedinConnection.connected}
        voiceAccuracy={voiceAccuracy}
        contentHealthMetrics={contentHealthMetrics}
        recentPublishedPosts={recentPublishedPosts}
        usage={usage}
      />
    </>
  )
}
