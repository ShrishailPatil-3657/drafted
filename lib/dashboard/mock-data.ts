/**
 * Dashboard data — real Supabase queries replacing the former mock-data.
 * Shapes are identical to the prior interface so no components need to change.
 */

import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/types/supabase'
import type { PostLite } from '@/lib/dashboard/derive'

export type TimeRange = '7d' | '30d' | '90d'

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
  trend: 'up' | 'down' | 'flat'
}

export type ImpressionPoint = { date: string; impressions: number }

export type RealPost = {
  id: string
  content: string
  published_at: string
  quality_signal: string | null
  linkedin_post_urn: string | null
}

export type DraftPost = { id: string; excerpt: string; tags: string[]; createdAt: string }
export type ReviewPost = { id: string; excerpt: string; tags: string[]; createdAt: string }
export type ScheduledPost = { id: string; excerpt: string; tags: string[]; scheduledFor: string }
export type PublishedPost = { id: string; excerpt: string; tags: string[]; publishedAt: string; linkedinPostUrn: string | null }

export type Pipeline = {
  draft: DraftPost[]
  review: ReviewPost[]
  scheduled: ScheduledPost[]
  published: PublishedPost[]
}

/**
 * Content health: 4 metrics for the current month. Posts-derived counts come
 * from the already-fetched `posts` array; only `captures` and `post_analytics`
 * (other tables) are queried — down from 6 queries to 2.
 */
export async function getContentHealthMetrics(
  supabase: SupabaseClient<Database>,
  userId: string,
  posts: PostLite[],
): Promise<GrowthMetric[]> {
  const monthStart = new Date()
  monthStart.setDate(1)
  monthStart.setHours(0, 0, 0, 0)
  const monthStartIso = monthStart.toISOString()

  const publishedThisMonth = (p: PostLite) =>
    p.status === 'published' && !!p.published_at && new Date(p.published_at) >= monthStart

  const published = posts.filter(publishedThisMonth).length
  const publishedCaptureIds = new Set(
    posts.filter((p) => publishedThisMonth(p) && p.capture_id).map((p) => p.capture_id as string),
  )

  const [capturesRes, analyticsRes] = await Promise.all([
    supabase
      .from('captures')
      .select('id, status')
      .eq('user_id', userId)
      .gte('created_at', monthStartIso),
    supabase
      .from('post_analytics')
      .select('recognition_score')
      .eq('user_id', userId)
      .not('recognition_score', 'is', null)
      .gte('created_at', monthStartIso),
  ])

  const allCaptures = capturesRes.data ?? []
  const totalCaptures = allCaptures.length
  const readyCaptures = allCaptures.filter((c) => c.status === 'ready').length
  const captureRate = totalCaptures > 0 ? Math.round((readyCaptures / totalCaptures) * 100) : 0

  const analyticsRows = analyticsRes.data ?? []
  const avgRecognition = analyticsRows.length > 0
    ? Math.round((analyticsRows.reduce((s, r) => s + (r.recognition_score ?? 0), 0) / analyticsRows.length) * 10) / 10
    : 0

  const thoughtToPublish = totalCaptures > 0
    ? Math.round((publishedCaptureIds.size / totalCaptures) * 100)
    : 0

  return [
    { key: 'published', label: 'Posts published', value: published, delta: 'this month', trend: 'flat' },
    { key: 'capture_rate', label: 'Capture rate', value: captureRate, suffix: '%', delta: 'of thoughts drafted', trend: 'flat' },
    { key: 'avg_recognition', label: 'Avg recognition', value: avgRecognition, suffix: '/10', delta: `${analyticsRows.length} scored`, trend: 'flat' },
    { key: 'thought_to_publish', label: 'Thought → publish', value: thoughtToPublish, suffix: '%', delta: `${publishedCaptureIds.size} captures published`, trend: 'flat' },
  ]
}

/** Last 5 published posts with quality_signal for the rating UI. Pure: derived
 *  from the posts array the page already fetched. */
export function getRecentPublishedPosts(posts: PostLite[]): RealPost[] {
  return posts
    .filter((p) => p.status === 'published' && p.published_at)
    .sort(
      (a, b) =>
        new Date(b.published_at as string).getTime() -
        new Date(a.published_at as string).getTime(),
    )
    .slice(0, 5)
    .map((p) => ({
      id: p.id,
      content: p.content,
      published_at: p.published_at as string,
      quality_signal: p.quality_signal,
      linkedin_post_urn: p.linkedin_post_urn,
    }))
}

/** Voice accuracy: approval rate over rated posts. Pure: derived from the posts
 *  array. The UI treats it as meaningful once ≥5 posts are rated. */
export function getVoiceAccuracy(posts: PostLite[]): VoiceAccuracy {
  const rated = posts.filter((p) => p.quality_signal != null)
  const sampleSize = rated.length
  const goodCount = rated.filter((p) => p.quality_signal === 'good').length
  const score = sampleSize > 0 ? Math.round((goodCount / sampleSize) * 100) : 0

  return { score, sampleSize, edited: sampleSize - goodCount }
}
