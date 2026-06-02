import { Suspense } from "react"
import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { Greeting } from "@/components/drafted/dashboard/greeting"
import { VoiceRing } from "@/components/drafted/dashboard/voice-ring"
import { NextMove } from "@/components/drafted/dashboard/next-move"
import { GrowthGlance } from "@/components/drafted/dashboard/growth-glance"
import { ImpressionsChart } from "@/components/drafted/dashboard/impressions-chart"
import { ContentPipeline } from "@/components/drafted/content-pipeline"
import { RecentPerformance } from "@/components/drafted/dashboard/recent-performance"
import { LinkedInNotice } from "@/components/drafted/dashboard/linkedin-notice"
import {
  getGreetingState,
  getGrowthMetrics,
  getNextMove,
  getRecentPosts,
  getVoiceAccuracy,
} from "@/lib/dashboard/mock-data"
import { getLinkedInConnection } from "@/lib/linkedin/connection"

export default async function Page() {
  // Auth + onboarding are guarded by the dashboard layout; here we just need
  // the user for this page's own data.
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
  const linkedinConnected = (await getLinkedInConnection(user.id)).connected

  return (
    <div className="@container/main mx-auto w-full max-w-295 px-4 py-8 lg:px-8 lg:py-10">
      <Suspense fallback={null}>
        <LinkedInNotice />
      </Suspense>

      {/* Hero — the briefing */}
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-start">
        <Greeting name={name} state={getGreetingState()} />
        <VoiceRing voice={getVoiceAccuracy()} />
      </div>

      {/* The split — action and its payoff, side by side */}
      <div className="mt-6 grid grid-cols-1 gap-4 @[820px]/main:grid-cols-[1.35fr_1fr]">
        <NextMove data={getNextMove()} />
        <GrowthGlance metrics={getGrowthMetrics()} connected={linkedinConnected} />
      </div>

      {/* Growth chart */}
      <div className="mt-8">
        <ImpressionsChart connected={linkedinConnected} />
      </div>

      {/* Operational pipeline */}
      <div className="mt-9">
        <ContentPipeline />
      </div>

      {/* Recent performance */}
      <div className="mt-9">
        <RecentPerformance posts={getRecentPosts()} connected={linkedinConnected} />
      </div>
    </div>
  )
}
