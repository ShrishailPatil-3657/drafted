/**
 * Dashboard data — the single swap seam.
 *
 * Today every getter reads from `app/dashboard/data.json` (sample data).
 * When real data is ready, replace the body of each getter with Supabase
 * queries (internal metrics) + LinkedIn API (growth) and NOTHING in the
 * components has to change. Mirror the provider-swap pattern in
 * `lib/ai/client.ts`: one file changes, the interface stays identical.
 */

import data from "@/app/dashboard/data.json"

export const IS_SAMPLE_DATA = true

export type TimeRange = "7d" | "30d" | "90d"

export type GreetingState = {
  pendingReview: number
  publishesInHours: number | null
}

export type VoiceAccuracy = {
  score: number
  sampleSize: number
  edited: number
}

export type NextMove = {
  id: string
  excerpt: string
  stage: string
  publishesInHours: number
  queue: {
    drafts: number
    scheduledThisWeek: number
    lastPublishedDaysAgo: number | null
    pendingReview: number
  }
} | null

export type GrowthMetric = {
  key: string
  label: string
  value: number
  suffix?: string
  delta: string
  trend: "up" | "down" | "flat"
}

export type ImpressionPoint = { date: string; impressions: number }

export type RecentPost = {
  id: string
  title: string
  publishedDaysAgo: number
  impressions: number
  engagement: number
  inbound: number
  best: boolean
}

export type DraftPost = { id: string; excerpt: string; tags: string[]; createdAt: string }
export type ReviewPost = { id: string; excerpt: string; tags: string[]; createdAt: string }
export type ScheduledPost = { id: string; excerpt: string; tags: string[]; scheduledFor: string }
export type PublishedPost = { id: string; excerpt: string; tags: string[]; publishedAt: string }

export type Pipeline = {
  draft: DraftPost[]
  review: ReviewPost[]
  scheduled: ScheduledPost[]
  published: PublishedPost[]
}

const nextMove = data.nextMove as NonNullable<NextMove>

// LinkedIn connection state is now authoritative in the DB — see
// `getLinkedInConnection` in lib/linkedin/connection.ts. The growth/impressions/
// recent surfaces still read their sample numbers from here until LinkedIn
// exposes member analytics; connecting only unlocks them.

export function getNextMove(): NextMove {
  return nextMove
}

export function getGreetingState(): GreetingState {
  return {
    pendingReview: nextMove?.queue.pendingReview ?? 0,
    publishesInHours: nextMove?.publishesInHours ?? null,
  }
}

export function getVoiceAccuracy(): VoiceAccuracy {
  return data.voiceAccuracy as VoiceAccuracy
}

export function getGrowthMetrics(): GrowthMetric[] {
  return data.growth as GrowthMetric[]
}

export function getImpressionsSeries(range: TimeRange): ImpressionPoint[] {
  const all = data.chartData as ImpressionPoint[]
  const days = range === "7d" ? 7 : range === "30d" ? 30 : 90
  return all.slice(-days)
}

export function getRecentPosts(): RecentPost[] {
  return data.recent as RecentPost[]
}

export function getPipeline(): Pipeline {
  return data.pipeline as Pipeline
}
