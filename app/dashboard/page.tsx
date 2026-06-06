import { Suspense } from "react"
import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { LinkedInNotice } from "@/components/drafted/dashboard/linkedin-notice"
import { DashboardLive } from "@/components/drafted/dashboard/dashboard-live"
import { getLinkedInConnection } from "@/lib/linkedin/connection"
import {
  getContentHealthMetrics,
  getPublishingCadence,
  getRecentPublishedPosts,
  getVoiceAccuracy,
} from "@/lib/dashboard/mock-data"
import { getMonthlyUsage } from "@/lib/usage"
import type { PostLite } from "@/lib/dashboard/derive"

export default async function Page() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", user.id)
    .single()

  const name = profile?.full_name?.split(" ")[0] ?? user.email?.split("@")[0] ?? "there"

  const [
    posts,
    linkedinConnection,
    voiceAccuracy,
    contentHealthMetrics,
    recentPublishedPosts,
    cadence7d,
    cadence30d,
    cadence90d,
    usage,
  ] = await Promise.all([
    supabase
      .from("posts")
      .select("id, content, source_idea, angle, status, scheduled_for, published_at, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .then((r) => (r.data ?? []) as PostLite[]),
    getLinkedInConnection(user.id),
    getVoiceAccuracy(),
    getContentHealthMetrics(),
    getRecentPublishedPosts(),
    getPublishingCadence("7d"),
    getPublishingCadence("30d"),
    getPublishingCadence("90d"),
    getMonthlyUsage(supabase, user.id),
  ])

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
        publishingCadence={{ "7d": cadence7d, "30d": cadence30d, "90d": cadence90d }}
        usage={usage}
      />
    </>
  )
}
