/**
 * Dashboard data — real Supabase queries replacing the former mock-data.
 * Shapes are identical to the prior interface so no components need to change.
 */

import { createClient } from '@/lib/supabase/server'
import { cookies } from 'next/headers'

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

async function authedSupabase() {
  await cookies()
  return createClient()
}

/** Content health: 4 real metrics from the posts table for this month. */
export async function getContentHealthMetrics(): Promise<GrowthMetric[]> {
  const supabase = await authedSupabase()
  const {
    data: { user },
  } = await (await supabase).auth.getUser()
  if (!user) return []

  const monthStart = new Date()
  monthStart.setDate(1)
  monthStart.setHours(0, 0, 0, 0)
  const monthStartIso = monthStart.toISOString()

  const [publishedRes, capturesRes, inReviewRes, ratedRes, analyticsRes, publishedCapturesRes] = await Promise.all([
    (await supabase)
      .from('posts')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('status', 'published')
      .gte('published_at', monthStartIso),
    (await supabase)
      .from('captures')
      .select('id, status', { count: 'exact' })
      .eq('user_id', user.id)
      .gte('created_at', monthStartIso),
    (await supabase)
      .from('posts')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('status', 'review'),
    (await supabase)
      .from('posts')
      .select('quality_signal')
      .eq('user_id', user.id)
      .not('quality_signal', 'is', null),
    (await supabase)
      .from('post_analytics')
      .select('recognition_score')
      .eq('user_id', user.id)
      .not('recognition_score', 'is', null)
      .gte('created_at', monthStartIso),
    (await supabase)
      .from('posts')
      .select('capture_id')
      .eq('user_id', user.id)
      .eq('status', 'published')
      .not('capture_id', 'is', null)
      .gte('published_at', monthStartIso),
  ])

  const published = publishedRes.count ?? 0
  const allCaptures = capturesRes.data ?? []
  const totalCaptures = allCaptures.length
  const readyCaptures = allCaptures.filter((c) => c.status === 'ready').length
  const captureRate = totalCaptures > 0 ? Math.round((readyCaptures / totalCaptures) * 100) : 0
  const inReview = inReviewRes.count ?? 0

  const ratedPosts = ratedRes.data ?? []
  const goodCount = ratedPosts.filter((p) => p.quality_signal === 'good').length
  const totalRated = ratedPosts.length
  const approvalRate = totalRated > 0 ? Math.round((goodCount / totalRated) * 100) : 0

  const analyticsRows = analyticsRes.data ?? []
  const avgRecognition = analyticsRows.length > 0
    ? Math.round((analyticsRows.reduce((s, r) => s + (r.recognition_score ?? 0), 0) / analyticsRows.length) * 10) / 10
    : 0

  const publishedCaptureIds = new Set((publishedCapturesRes.data ?? []).map((p) => p.capture_id))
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

/** Publishing cadence: count of posts published per day for the last N days. */
export async function getPublishingCadence(range: TimeRange): Promise<ImpressionPoint[]> {
  const supabase = await authedSupabase()
  const {
    data: { user },
  } = await (await supabase).auth.getUser()
  if (!user) return []

  const days = range === '7d' ? 7 : range === '30d' ? 30 : 90
  const since = new Date()
  since.setDate(since.getDate() - days)
  since.setHours(0, 0, 0, 0)

  const { data } = await (await supabase)
    .from('posts')
    .select('published_at')
    .eq('user_id', user.id)
    .eq('status', 'published')
    .gte('published_at', since.toISOString())
    .order('published_at', { ascending: true })

  // Build a date → count map, then fill all days in the range with 0 if missing.
  const counts: Record<string, number> = {}
  for (const p of data ?? []) {
    if (!p.published_at) continue
    const day = p.published_at.slice(0, 10)
    counts[day] = (counts[day] ?? 0) + 1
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

/** Last 5 published posts with quality_signal for the rating UI. */
export async function getRecentPublishedPosts(): Promise<RealPost[]> {
  const supabase = await authedSupabase()
  const {
    data: { user },
  } = await (await supabase).auth.getUser()
  if (!user) return []

  const { data } = await (await supabase)
    .from('posts')
    .select('id, content, published_at, quality_signal, linkedin_post_urn')
    .eq('user_id', user.id)
    .eq('status', 'published')
    .order('published_at', { ascending: false })
    .limit(5)

  return (data ?? []) as RealPost[]
}

/** Voice accuracy: real approval rate once ≥5 posts are rated. */
export async function getVoiceAccuracy(): Promise<VoiceAccuracy> {
  const supabase = await authedSupabase()
  const {
    data: { user },
  } = await (await supabase).auth.getUser()
  if (!user) return { score: 0, sampleSize: 0, edited: 0 }

  const { data } = await (await supabase)
    .from('posts')
    .select('quality_signal')
    .eq('user_id', user.id)
    .not('quality_signal', 'is', null)

  const rated = data ?? []
  const sampleSize = rated.length
  const goodCount = rated.filter((p) => p.quality_signal === 'good').length
  const score = sampleSize > 0 ? Math.round((goodCount / sampleSize) * 100) : 0

  return { score, sampleSize, edited: sampleSize - goodCount }
}
