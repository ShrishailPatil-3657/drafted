'use server'

import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import type { FounderMemory, VoiceMetrics, PostAnalytics, EditDiff } from '@/types/voice'
import type { Json } from '@/types/supabase'

type ActionResult<T = undefined> =
  | (T extends undefined ? { success: true } : { success: true; data: T })
  | { success: false; error: string }

async function authed() {
  await cookies()
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  return { supabase, user }
}

export async function getFounderMemory(): Promise<FounderMemory | null> {
  const { supabase, user } = await authed()
  if (!user) return null

  const { data } = await supabase
    .from('founder_memory')
    .select('*')
    .eq('user_id', user.id)
    .maybeSingle()

  if (!data) return null

  return {
    beliefs: (data.beliefs as string[]) ?? [],
    anti_beliefs: (data.anti_beliefs as string[]) ?? [],
    recurring_themes: (data.recurring_themes as string[]) ?? [],
    story_vault: (data.story_vault as FounderMemory['story_vault']) ?? {
      first_customer: null,
      first_hire: null,
      biggest_mistake: null,
      pivot_moment: null,
    },
    founder_dictionary: (data.founder_dictionary as Record<string, number>) ?? {},
    founder_type: data.founder_type ?? null,
  }
}

export async function upsertFounderMemory(
  partial: Partial<FounderMemory>
): Promise<ActionResult> {
  const { supabase, user } = await authed()
  if (!user) return { success: false, error: 'Not authenticated' }

  const { data: existing } = await supabase
    .from('founder_memory')
    .select('*')
    .eq('user_id', user.id)
    .maybeSingle()

  const current: FounderMemory = existing
    ? {
        beliefs: (existing.beliefs as string[]) ?? [],
        anti_beliefs: (existing.anti_beliefs as string[]) ?? [],
        recurring_themes: (existing.recurring_themes as string[]) ?? [],
        story_vault: (existing.story_vault as FounderMemory['story_vault']) ?? {
          first_customer: null,
          first_hire: null,
          biggest_mistake: null,
          pivot_moment: null,
        },
        founder_dictionary: (existing.founder_dictionary as Record<string, number>) ?? {},
        founder_type: existing.founder_type ?? null,
      }
    : {
        beliefs: [],
        anti_beliefs: [],
        recurring_themes: [],
        story_vault: {
          first_customer: null,
          first_hire: null,
          biggest_mistake: null,
          pivot_moment: null,
        },
        founder_dictionary: {},
        founder_type: null,
      }

  // Deep merge: arrays append (deduplicated), dictionary merges counts
  const merged: FounderMemory = {
    beliefs: dedupe([...current.beliefs, ...(partial.beliefs ?? [])]),
    anti_beliefs: dedupe([...current.anti_beliefs, ...(partial.anti_beliefs ?? [])]),
    recurring_themes: dedupe([...current.recurring_themes, ...(partial.recurring_themes ?? [])]),
    story_vault: { ...current.story_vault, ...(partial.story_vault ?? {}) },
    founder_dictionary: mergeDictionary(
      current.founder_dictionary,
      partial.founder_dictionary ?? {}
    ),
    founder_type: partial.founder_type ?? current.founder_type,
  }

  const { error } = await supabase.from('founder_memory').upsert(
    {
      user_id: user.id,
      beliefs: merged.beliefs as Json,
      anti_beliefs: merged.anti_beliefs as Json,
      recurring_themes: merged.recurring_themes as Json,
      story_vault: merged.story_vault as Json,
      founder_dictionary: merged.founder_dictionary as Json,
      founder_type: merged.founder_type,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' }
  )

  if (error) return { success: false, error: error.message }
  return { success: true }
}

export async function upsertVoiceMetrics(
  metrics: Partial<VoiceMetrics>
): Promise<ActionResult> {
  const { supabase, user } = await authed()
  if (!user) return { success: false, error: 'Not authenticated' }

  const { error } = await supabase
    .from('voice_profiles')
    .update({
      ...(metrics.vulnerability_score != null && { vulnerability_score: metrics.vulnerability_score }),
      ...(metrics.contrarian_score != null && { contrarian_score: metrics.contrarian_score }),
      ...(metrics.specificity_score != null && { specificity_score: metrics.specificity_score }),
      ...(metrics.opening_style != null && { opening_style: metrics.opening_style }),
      ...(metrics.lesson_style != null && { lesson_style: metrics.lesson_style }),
      ...(metrics.storytelling_pref != null && { storytelling_pref: metrics.storytelling_pref }),
      ...(metrics.favorite_transitions != null && { favorite_transitions: metrics.favorite_transitions as Json }),
      ...(metrics.favorite_patterns != null && { favorite_patterns: metrics.favorite_patterns as Json }),
      ...(metrics.capitalization_style != null && { capitalization_style: metrics.capitalization_style }),
      updated_at: new Date().toISOString(),
    })
    .eq('user_id', user.id)

  if (error) return { success: false, error: error.message }
  return { success: true }
}

export async function savePostAnalytics(
  postId: string,
  analytics: Partial<PostAnalytics>
): Promise<ActionResult> {
  const { supabase, user } = await authed()
  if (!user) return { success: false, error: 'Not authenticated' }

  const { error } = await supabase.from('post_analytics').upsert(
    {
      post_id: postId,
      user_id: user.id,
      ...(analytics.recognition_score != null && { recognition_score: analytics.recognition_score }),
      ...(analytics.specificity_survival != null && { specificity_survival: analytics.specificity_survival }),
      ...(analytics.edit_diff != null && { edit_diff: analytics.edit_diff as Json }),
      ...(analytics.original_draft != null && { original_draft: analytics.original_draft }),
      ...(analytics.final_content != null && { final_content: analytics.final_content }),
      ...(analytics.first_draft_accepted != null && { first_draft_accepted: analytics.first_draft_accepted }),
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'post_id' }
  )

  if (error) return { success: false, error: error.message }
  return { success: true }
}

export async function getPostAnalytics(postId: string): Promise<PostAnalytics | null> {
  const { supabase, user } = await authed()
  if (!user) return null

  const { data } = await supabase
    .from('post_analytics')
    .select('*')
    .eq('post_id', postId)
    .eq('user_id', user.id)
    .maybeSingle()

  if (!data) return null

  return {
    recognition_score: data.recognition_score ?? null,
    specificity_survival: data.specificity_survival ?? null,
    edit_diff: data.edit_diff as EditDiff | null,
    original_draft: data.original_draft ?? null,
    final_content: data.final_content ?? null,
    first_draft_accepted: data.first_draft_accepted ?? null,
  }
}

export async function getRecentPostAnalytics(limit = 5): Promise<PostAnalytics[]> {
  const { supabase, user } = await authed()
  if (!user) return []

  const { data } = await supabase
    .from('post_analytics')
    .select('*')
    .eq('user_id', user.id)
    .not('recognition_score', 'is', null)
    .order('created_at', { ascending: false })
    .limit(limit)

  return (data ?? []).map((d) => ({
    recognition_score: d.recognition_score ?? null,
    specificity_survival: d.specificity_survival ?? null,
    edit_diff: d.edit_diff as EditDiff | null,
    original_draft: d.original_draft ?? null,
    final_content: d.final_content ?? null,
    first_draft_accepted: d.first_draft_accepted ?? null,
  }))
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function dedupe(arr: string[]): string[] {
  return [...new Set(arr.map((s) => s.trim()).filter(Boolean))]
}

function mergeDictionary(
  a: Record<string, number>,
  b: Record<string, number>
): Record<string, number> {
  const result = { ...a }
  for (const [phrase, count] of Object.entries(b)) {
    result[phrase] = (result[phrase] ?? 0) + count
  }
  return result
}
