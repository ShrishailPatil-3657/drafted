/**
 * Real-data derivation for the dashboard. Pure functions that turn a user's
 * posts into the same shapes the dashboard components already consume — so the
 * components don't change, we just feed them real numbers instead of sample
 * data (the swap seam described in `mock-data.ts`).
 */
import { angleLabel } from "@/lib/create/angles"
import type {
  GreetingState,
  ImpressionPoint,
  NextMove,
  Pipeline,
  TimeRange,
} from "@/lib/dashboard/mock-data"

export type PostLite = {
  id: string
  content: string
  source_idea: string | null
  angle: string | null
  status: string
  scheduled_for: string | null
  published_at: string | null
  created_at: string
  linkedin_post_urn: string | null
  quality_signal: string | null
  capture_id: string | null
}

const MS_PER_HOUR = 1000 * 60 * 60
const MS_PER_DAY = MS_PER_HOUR * 24

function excerptOf(p: PostLite): string {
  const text = (p.content || p.source_idea || "").trim()
  return text.length > 180 ? `${text.slice(0, 180).trim()}…` : text
}

function tagsOf(p: PostLite): string[] {
  return [angleLabel(p.angle)]
}

/** Hours until the soonest future scheduled post, rounded; null if none. */
function nextPublishHours(posts: PostLite[]): number | null {
  const now = Date.now()
  const upcoming = posts
    .filter((p) => p.status === "scheduled" && p.scheduled_for)
    .map((p) => new Date(p.scheduled_for as string).getTime())
    .filter((t) => t > now)
    .sort((a, b) => a - b)
  const soonest = upcoming[0]
  if (soonest === undefined) return null
  return Math.max(1, Math.round((soonest - now) / MS_PER_HOUR))
}

/** Whole days since the most recent published post; null if never published. */
function lastPublishedDaysAgo(posts: PostLite[]): number | null {
  const times = posts
    .filter((p) => p.status === "published" && p.published_at)
    .map((p) => new Date(p.published_at as string).getTime())
  if (times.length === 0) return null
  return Math.floor((Date.now() - Math.max(...times)) / MS_PER_DAY)
}

function scheduledThisWeek(posts: PostLite[]): number {
  const now = Date.now()
  const weekOut = now + 7 * MS_PER_DAY
  return posts.filter((p) => {
    if (p.status !== "scheduled" || !p.scheduled_for) return false
    const t = new Date(p.scheduled_for).getTime()
    return t >= now && t <= weekOut
  }).length
}

export function deriveGreetingState(posts: PostLite[]): GreetingState {
  return {
    pendingReview: posts.filter((p) => p.status === "review").length,
    publishesInHours: nextPublishHours(posts),
  }
}

export function deriveNextMove(posts: PostLite[]): NextMove {
  // Posts arrive newest-first. The next move is the freshest post awaiting
  // review (something to approve). No review posts → empty state.
  const review = posts.find((p) => p.status === "review")
  if (!review) return null

  return {
    id: review.id,
    excerpt: excerptOf(review),
    stage: "review",
    publishesInHours: nextPublishHours(posts) ?? 0,
    queue: {
      drafts: posts.filter((p) => p.status === "draft").length,
      scheduledThisWeek: scheduledThisWeek(posts),
      lastPublishedDaysAgo: lastPublishedDaysAgo(posts),
      pendingReview: posts.filter((p) => p.status === "review").length,
    },
  }
}

/** Derive publishing cadence from client-side posts state so the chart updates
 *  instantly after publish/schedule without a server round-trip. */
export function deriveCadence(posts: PostLite[], range: TimeRange): ImpressionPoint[] {
  const days = range === "7d" ? 7 : range === "30d" ? 30 : 90
  const since = new Date()
  since.setDate(since.getDate() - days)
  since.setHours(0, 0, 0, 0)

  const counts: Record<string, number> = {}
  for (const p of posts) {
    if (p.status !== "published" || !p.published_at) continue
    const d = new Date(p.published_at)
    if (d < since) continue
    const key = d.toISOString().slice(0, 10)
    counts[key] = (counts[key] ?? 0) + 1
  }

  const result: ImpressionPoint[] = []
  for (let i = 0; i < days; i++) {
    const d = new Date(since)
    d.setDate(since.getDate() + i)
    const key = d.toISOString().slice(0, 10)
    result.push({ date: key, impressions: counts[key] ?? 0 })
  }
  return result
}

export function derivePipeline(posts: PostLite[], perColumn = 6): Pipeline {
  const take = (status: string) => posts.filter((p) => p.status === status).slice(0, perColumn)
  return {
    draft: take("draft").map((p) => ({
      id: p.id,
      excerpt: excerptOf(p),
      tags: tagsOf(p),
      createdAt: p.created_at,
    })),
    review: take("review").map((p) => ({
      id: p.id,
      excerpt: excerptOf(p),
      tags: tagsOf(p),
      createdAt: p.created_at,
    })),
    scheduled: take("scheduled").map((p) => ({
      id: p.id,
      excerpt: excerptOf(p),
      tags: tagsOf(p),
      scheduledFor: p.scheduled_for ?? p.created_at,
    })),
    published: take("published").map((p) => ({
      id: p.id,
      excerpt: excerptOf(p),
      tags: tagsOf(p),
      publishedAt: p.published_at ?? p.created_at,
      linkedinPostUrn: p.linkedin_post_urn,
    })),
  }
}
