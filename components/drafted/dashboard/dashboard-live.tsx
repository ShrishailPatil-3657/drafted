"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import {
  deriveCadence,
  deriveGreetingState,
  deriveNextMove,
  derivePipeline,
  type PostLite,
} from "@/lib/dashboard/derive"
import type {
  GrowthMetric,
  RealPost,
  VoiceAccuracy,
} from "@/lib/dashboard/mock-data"
import type { MonthlyUsage } from "@/lib/usage"
import { CaptureBar } from "@/components/drafted/dashboard/capture-bar"
import { IdeaGenerator } from "@/components/drafted/create/idea-generator"
import { MobileHome } from "@/components/drafted/dashboard/mobile-home"
import { Greeting } from "@/components/drafted/dashboard/greeting"
import { VoiceRing } from "@/components/drafted/dashboard/voice-ring"
import { NextMove } from "@/components/drafted/dashboard/next-move"
import { GrowthGlance } from "@/components/drafted/dashboard/growth-glance"
import { ImpressionsChart } from "@/components/drafted/dashboard/impressions-chart"
import { ContentPipeline } from "@/components/drafted/content-pipeline"
import { RecentPerformance } from "@/components/drafted/dashboard/recent-performance"
import { PushOptIn } from "@/components/drafted/pwa/push-opt-in"

// How long to keep polling after a capture (ms) and at what interval.
const POLL_DURATION_MS = 90_000
const POLL_INTERVAL_MS = 2_000

type Props = {
  userId: string
  name: string
  initialPosts: PostLite[]
  linkedinConnected: boolean
  voiceAccuracy: VoiceAccuracy
  contentHealthMetrics: GrowthMetric[]
  recentPublishedPosts: RealPost[]
  usage?: MonthlyUsage
}

export function DashboardLive({
  userId,
  name,
  initialPosts,
  linkedinConnected,
  voiceAccuracy,
  contentHealthMetrics,
  recentPublishedPosts,
  usage,
}: Props) {
  const [posts, setPosts] = useState<PostLite[]>(initialPosts)
  const [captureCount, setCaptureCount] = useState(0)
  const pollTimer = useRef<ReturnType<typeof setInterval> | null>(null)
  const pollStop = useRef<ReturnType<typeof setTimeout> | null>(null)
  const supabaseRef = useRef(createClient())

  const refetch = useCallback(async () => {
    const { data } = await supabaseRef.current
      .from("posts")
      .select("id, content, source_idea, angle, status, scheduled_for, published_at, created_at, linkedin_post_urn, quality_signal, capture_id")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
    if (data) setPosts(data as PostLite[])
  }, [userId])

  // Realtime subscription — no filter so admin-client inserts are reliably received.
  // RLS SELECT policy (auth.uid() = user_id) ensures we only get our own rows.
  useEffect(() => {
    const supabase = supabaseRef.current
    const channel = supabase
      .channel(`dashboard-posts-${userId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "posts" },
        () => { void refetch() }
      )
      .subscribe((status) => {
        // Catch any inserts that happened between page load and subscription ready.
        if (status === "SUBSCRIBED") void refetch()
      })

    return () => { void supabase.removeChannel(channel) }
  }, [userId, refetch])

  // After a capture submit, poll every 2s for 90s as a belt-and-suspenders
  // fallback (generation takes 10–30s; Realtime alone is not guaranteed).
  const startPolling = useCallback(() => {
    if (pollTimer.current) return // already polling

    pollTimer.current = setInterval(() => { void refetch() }, POLL_INTERVAL_MS)

    pollStop.current = setTimeout(() => {
      if (pollTimer.current) {
        clearInterval(pollTimer.current)
        pollTimer.current = null
      }
    }, POLL_DURATION_MS)
  }, [refetch])

  useEffect(() => {
    return () => {
      if (pollTimer.current) clearInterval(pollTimer.current)
      if (pollStop.current) clearTimeout(pollStop.current)
    }
  }, [])

  // Bumped on every successful capture — starts the poll and cues the push
  // opt-in (the high-intent moment right after a founder drops a thought).
  const onCapture = useCallback(() => {
    startPolling()
    setCaptureCount((c) => c + 1)
  }, [startPolling])

  const router = useRouter()
  const greetingState = deriveGreetingState(posts)
  const nextMove = deriveNextMove(posts)
  const pipeline = derivePipeline(posts)

  // Recompute cadence client-side whenever posts change so the chart updates
  // immediately after publish/schedule without a full server navigation.
  const liveCadence = useMemo(
    () => ({
      "7d": deriveCadence(posts, "7d"),
      "30d": deriveCadence(posts, "30d"),
      "90d": deriveCadence(posts, "90d"),
    }),
    [posts],
  )

  // Patch the "posts published this month" metric from live posts state so the
  // content health card updates immediately when a post is published.
  const liveContentHealth = useMemo(() => {
    const monthStart = new Date()
    monthStart.setDate(1)
    monthStart.setHours(0, 0, 0, 0)
    const publishedThisMonth = posts.filter(
      (p) => p.status === "published" && p.published_at && new Date(p.published_at) >= monthStart
    ).length
    return contentHealthMetrics.map((m) =>
      m.key === "published" ? { ...m, value: publishedThisMonth } : m
    )
  }, [posts, contentHealthMetrics])

  const latestReview = posts.find((p) => p.status === "review")
  const reviewPeek = {
    count: greetingState.pendingReview,
    excerpt: latestReview?.source_idea ?? latestReview?.content?.slice(0, 140) ?? null,
  }

  return (
    <>
      <MobileHome name={name} review={reviewPeek} usage={usage} onCapture={onCapture} />
      <PushOptIn trigger={captureCount} />

      <div className="@container/main mx-auto hidden w-full max-w-295 px-4 py-8 md:block lg:px-8 lg:py-10">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-start">
          <Greeting name={name} state={greetingState} />
          <VoiceRing voice={voiceAccuracy} linkedinConnected={linkedinConnected} />
        </div>

        <div className="mt-6">
          <CaptureBar onCapture={onCapture} usage={usage} />
          <div className="mt-3">
            <IdeaGenerator
              onSelectIdea={(title, angle) => {
                router.push(
                  `/dashboard/create?idea=${encodeURIComponent(title)}&angle=${encodeURIComponent(angle)}`
                )
              }}
            />
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 @[820px]/main:grid-cols-[1.35fr_1fr]">
          <NextMove data={nextMove} />
          <GrowthGlance metrics={liveContentHealth} />
        </div>

        <div className="mt-8">
          <ImpressionsChart seriesByRange={liveCadence} />
        </div>

        <div className="mt-9">
          <ContentPipeline data={pipeline} />
        </div>

        <div className="mt-9">
          <RecentPerformance posts={recentPublishedPosts} />
        </div>
      </div>
    </>
  )
}
