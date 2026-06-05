'use server'

import { cookies } from 'next/headers'
import { after } from 'next/server'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import {
  detectMentions,
  generateDistinctPosts,
  generateFollowupQuestion,
  generatePostVariations,
  refinePostText,
} from '@/lib/ai/client'
import { getLinkedInToken } from '@/lib/linkedin/connection'
import { publishStoredPost } from '@/lib/linkedin/publish-post'
import { searchEntities, LinkedInAccessError, type EntityCandidate } from '@/lib/linkedin/search'
import type { GeneratedVoiceProfile } from '@/types/voice'
import type { Json, Tables, TablesInsert } from '@/types/supabase'

export type Post = Tables<'posts'>
/** Stored without positions; LinkedIn span offsets are computed at publish. */
export type PostMention = { name: string; urn: string }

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

async function loadVoiceProfile(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string
): Promise<GeneratedVoiceProfile | null> {
  const { data } = await supabase
    .from('voice_profiles')
    .select('generated_profile')
    .eq('user_id', userId)
    .maybeSingle()
  return (data?.generated_profile as GeneratedVoiceProfile | null) ?? null
}

/** Step 2: one sharp follow-up question to find the hook. */
export async function generateFollowup(input: {
  idea: string
  angle: string
}): Promise<ActionResult<{ question: string }>> {
  const { supabase, user } = await authed()
  if (!user) return { success: false, error: 'Not authenticated' }
  if (!input.idea.trim()) return { success: false, error: 'Tell me your idea first.' }

  try {
    const profile = await loadVoiceProfile(supabase, user.id)
    const question = await generateFollowupQuestion({ idea: input.idea, angle: input.angle, profile })
    return { success: true, data: { question } }
  } catch (err) {
    console.error('[generateFollowup]', err)
    return { success: false, error: 'Could not think of a follow-up. Try generating directly.' }
  }
}

/** Step 3: three distinct takes in the founder's voice. */
export async function generateVariations(input: {
  idea: string
  angle: string
  followupQuestion?: string
  followupAnswer?: string
  feedback?: string
  previous?: string[]
}): Promise<ActionResult<{ variations: string[] }>> {
  const { supabase, user } = await authed()
  if (!user) return { success: false, error: 'Not authenticated' }
  if (!input.idea.trim()) return { success: false, error: 'Tell me your idea first.' }

  try {
    const profile = await loadVoiceProfile(supabase, user.id)
    const variations = await generatePostVariations({ ...input, profile })
    if (variations.length === 0) return { success: false, error: 'Generation came back empty. Try again.' }
    return { success: true, data: { variations } }
  } catch (err) {
    console.error('[generateVariations]', err)
    return { success: false, error: 'Generation failed. Give it another go.' }
  }
}

// ─── Async capture: drop a thought now, posts generated in the background ────

/**
 * Background worker: turn one capture into several distinct review-ready posts.
 * Uses the service-role client because it runs after the HTTP response (via
 * `after()`), outside the user's request/session — every write is explicitly
 * scoped to `userId`. On any failure the capture is marked `failed` so the UI
 * can offer a retry.
 */
async function runCaptureGeneration(
  captureId: string,
  userId: string,
  rawText: string
): Promise<void> {
  const admin = createAdminClient()
  try {
    const { data: vp } = await admin
      .from('voice_profiles')
      .select('generated_profile')
      .eq('user_id', userId)
      .maybeSingle()
    const profile = (vp?.generated_profile as GeneratedVoiceProfile | null) ?? null

    const posts = await generateDistinctPosts({ idea: rawText, profile })
    if (posts.length === 0) throw new Error('generation returned no posts')

    const rows: TablesInsert<'posts'>[] = posts.map((p) => ({
      user_id: userId,
      capture_id: captureId,
      content: p.content,
      angle: p.angle,
      source_idea: rawText,
      status: 'review',
    }))
    const { error: insErr } = await admin.from('posts').insert(rows)
    if (insErr) throw insErr

    await admin
      .from('captures')
      .update({ status: 'ready', updated_at: new Date().toISOString() })
      .eq('id', captureId)
  } catch (err) {
    console.error('[runCaptureGeneration]', err)
    await admin
      .from('captures')
      .update({ status: 'failed', updated_at: new Date().toISOString() })
      .eq('id', captureId)
  }
}

/**
 * Save a raw thought instantly and kick off generation in the background so the
 * founder is free to leave. Posts land in the review queue when ready.
 */
export async function createCapture(input: {
  rawText: string
  source: 'voice' | 'text'
}): Promise<ActionResult<{ captureId: string }>> {
  const { supabase, user } = await authed()
  if (!user) return { success: false, error: 'Not authenticated' }
  const rawText = input.rawText.trim()
  if (!rawText) return { success: false, error: 'Tell me your thought first.' }

  const { data, error } = await supabase
    .from('captures')
    .insert({ user_id: user.id, raw_text: rawText, source: input.source, status: 'processing' })
    .select('id')
    .single()

  if (error || !data) {
    console.error('[createCapture]', error)
    return { success: false, error: 'Could not save your thought. Try again.' }
  }

  const captureId = data.id
  const userId = user.id
  // Runs after the response is sent — the founder never waits on generation.
  after(() => runCaptureGeneration(captureId, userId, rawText))

  revalidatePath('/dashboard')
  return { success: true, data: { captureId } }
}

/** Retry generation for a capture that failed or is stuck processing. */
export async function generateFromCapture(input: {
  captureId: string
}): Promise<ActionResult> {
  const { supabase, user } = await authed()
  if (!user) return { success: false, error: 'Not authenticated' }

  const { data: capture, error } = await supabase
    .from('captures')
    .select('id, raw_text')
    .eq('id', input.captureId)
    .eq('user_id', user.id)
    .single()
  if (error || !capture) return { success: false, error: 'Could not find that thought.' }

  await supabase
    .from('captures')
    .update({ status: 'processing', updated_at: new Date().toISOString() })
    .eq('id', capture.id)
    .eq('user_id', user.id)

  const userId = user.id
  const rawText = capture.raw_text
  after(() => runCaptureGeneration(capture.id, userId, rawText))

  revalidatePath('/dashboard')
  revalidatePath('/dashboard/review')
  return { success: true }
}

/**
 * Rework a single post with a different angle and/or extra context, rewriting
 * it in place. Reuses the distinct-post generator with a single angle so the
 * founder can reshape a post from My Posts without starting over.
 */
export async function reworkPost(input: {
  id: string
  angle: string
  extraContext?: string
}): Promise<ActionResult<{ content: string }>> {
  const { supabase, user } = await authed()
  if (!user) return { success: false, error: 'Not authenticated' }

  const { data: post, error } = await supabase
    .from('posts')
    .select('source_idea, content')
    .eq('id', input.id)
    .eq('user_id', user.id)
    .single()
  if (error || !post) return { success: false, error: 'Could not find that post.' }

  const base = post.source_idea ?? post.content
  const idea = [base, input.extraContext?.trim()].filter(Boolean).join('\n\nMore context: ')

  try {
    const profile = await loadVoiceProfile(supabase, user.id)
    const [generated] = await generateDistinctPosts({ idea, profile, angles: [input.angle] })
    const content = generated?.content?.trim()
    if (!content) return { success: false, error: 'Rework came back empty. Try again.' }

    const { error: updErr } = await supabase
      .from('posts')
      .update({ content, angle: input.angle })
      .eq('id', input.id)
      .eq('user_id', user.id)
    if (updErr) return { success: false, error: 'Could not save the rework.' }

    revalidatePath('/dashboard/posts')
    return { success: true, data: { content } }
  } catch (err) {
    console.error('[reworkPost]', err)
    return { success: false, error: 'Rework failed. Give it another go.' }
  }
}

/** Names of people/companies the AI sees in the post — to prompt tagging. */
export async function detectPostMentions(input: {
  content: string
}): Promise<ActionResult<{ names: string[] }>> {
  const { user } = await authed()
  if (!user) return { success: false, error: 'Not authenticated' }
  try {
    const names = await detectMentions(input.content)
    return { success: true, data: { names } }
  } catch (err) {
    console.error('[detectPostMentions]', err)
    return { success: true, data: { names: [] } }
  }
}

/** Search LinkedIn for a person/company to tag. */
export async function searchMentions(input: {
  query: string
}): Promise<ActionResult<{ candidates: EntityCandidate[] }>> {
  const { user } = await authed()
  if (!user) return { success: false, error: 'Not authenticated' }
  const token = await getLinkedInToken(user.id)
  if (!token) return { success: false, error: 'Connect LinkedIn first to tag people.' }

  try {
    const candidates = await searchEntities({ accessToken: token.accessToken, query: input.query })
    return { success: true, data: { candidates } }
  } catch (err) {
    if (err instanceof LinkedInAccessError) return { success: false, error: err.message }
    console.error('[searchMentions]', err)
    return { success: false, error: 'LinkedIn search failed. Try again.' }
  }
}

/** Record a "not my type" signal on a generated take, so we learn what to avoid. */
export async function recordDislike(input: {
  variationText: string
  angle?: string
  idea?: string
  reason?: string
}): Promise<ActionResult> {
  const { supabase, user } = await authed()
  if (!user) return { success: false, error: 'Not authenticated' }
  const { error } = await supabase.from('generation_feedback').insert({
    user_id: user.id,
    variation_text: input.variationText,
    angle: input.angle ?? null,
    idea: input.idea ?? null,
    reason: input.reason ?? null,
  })
  if (error) {
    console.error('[recordDislike]', error)
    return { success: false, error: 'Could not save that.' }
  }
  return { success: true }
}

/** Editor assist: punchier hook, tighten, etc. Returns the edited text. */
export async function refinePost(input: {
  content: string
  instruction: string
}): Promise<ActionResult<{ content: string }>> {
  const { supabase, user } = await authed()
  if (!user) return { success: false, error: 'Not authenticated' }
  if (!input.content.trim()) return { success: false, error: 'Nothing to refine yet.' }

  try {
    const profile = await loadVoiceProfile(supabase, user.id)
    const content = await refinePostText({ content: input.content, instruction: input.instruction, profile })
    return { success: true, data: { content } }
  } catch (err) {
    console.error('[refinePost]', err)
    return { success: false, error: 'Could not refine that. Try again.' }
  }
}

/**
 * Create or update a draft. Only fields actually passed are written, so a
 * lightweight autosave (content + media) never wipes followup/variations.
 */
export async function saveDraft(input: {
  id?: string
  content?: string
  angle?: string
  sourceIdea?: string
  followupQuestion?: string
  followupAnswer?: string
  variations?: string[]
  mediaUrl?: string | null
  mediaType?: string | null
  mentions?: PostMention[] | null
}): Promise<ActionResult<{ post: Post }>> {
  const { supabase, user } = await authed()
  if (!user) return { success: false, error: 'Not authenticated' }

  const fields: Partial<TablesInsert<'posts'>> = {}
  if (input.content !== undefined) fields.content = input.content
  if (input.angle !== undefined) fields.angle = input.angle ?? null
  if (input.sourceIdea !== undefined) fields.source_idea = input.sourceIdea ?? null
  if (input.followupQuestion !== undefined) fields.followup_question = input.followupQuestion ?? null
  if (input.followupAnswer !== undefined) fields.followup_answer = input.followupAnswer ?? null
  if (input.variations !== undefined) fields.variations = input.variations ?? null
  if (input.mediaUrl !== undefined) fields.media_url = input.mediaUrl
  if (input.mediaType !== undefined) fields.media_type = input.mediaType
  if (input.mentions !== undefined) fields.mentions = (input.mentions ?? null) as Json

  const query = input.id
    ? supabase.from('posts').update(fields).eq('id', input.id).eq('user_id', user.id).select().single()
    : supabase.from('posts').insert({ ...fields, user_id: user.id, status: 'draft' }).select().single()

  const { data, error } = await query
  if (error || !data) {
    console.error('[saveDraft]', error)
    return { success: false, error: 'Could not save your draft.' }
  }
  revalidatePath('/dashboard')
  return { success: true, data: { post: data } }
}

/** Move a draft into the scheduled state for a future publish time. */
export async function schedulePost(input: {
  id: string
  content: string
  scheduledFor: string
}): Promise<ActionResult<{ post: Post }>> {
  const { supabase, user } = await authed()
  if (!user) return { success: false, error: 'Not authenticated' }
  if (new Date(input.scheduledFor).getTime() <= Date.now()) {
    return { success: false, error: 'Pick a time in the future.' }
  }

  const { data, error } = await supabase
    .from('posts')
    .update({ content: input.content, status: 'scheduled', scheduled_for: input.scheduledFor })
    .eq('id', input.id)
    .eq('user_id', user.id)
    .select()
    .single()

  if (error || !data) {
    console.error('[schedulePost]', error)
    return { success: false, error: 'Could not schedule the post.' }
  }
  revalidatePath('/dashboard')
  revalidatePath('/dashboard/calendar')
  return { success: true, data: { post: data } }
}

/**
 * Move a scheduled (or failed) post to a new time without touching its content.
 * Lighter than schedulePost — used by drag-to-reschedule and the chip picker.
 */
export async function reschedulePost(input: {
  id: string
  scheduledFor: string
}): Promise<ActionResult> {
  const { supabase, user } = await authed()
  if (!user) return { success: false, error: 'Not authenticated' }
  if (new Date(input.scheduledFor).getTime() <= Date.now()) {
    return { success: false, error: 'Pick a time in the future.' }
  }

  const { error } = await supabase
    .from('posts')
    .update({ status: 'scheduled', scheduled_for: input.scheduledFor, publish_error: null })
    .eq('id', input.id)
    .eq('user_id', user.id)

  if (error) {
    console.error('[reschedulePost]', error)
    return { success: false, error: 'Could not move the post.' }
  }
  revalidatePath('/dashboard/calendar')
  revalidatePath('/dashboard')
  return { success: true }
}

/** Pull a post off the calendar — back to a plain draft. */
export async function unschedulePost(input: { id: string }): Promise<ActionResult> {
  const { supabase, user } = await authed()
  if (!user) return { success: false, error: 'Not authenticated' }

  const { error } = await supabase
    .from('posts')
    .update({ status: 'draft', scheduled_for: null })
    .eq('id', input.id)
    .eq('user_id', user.id)

  if (error) {
    console.error('[unschedulePost]', error)
    return { success: false, error: 'Could not unschedule the post.' }
  }
  revalidatePath('/dashboard/calendar')
  revalidatePath('/dashboard')
  return { success: true }
}

/** Re-arm a failed post so the cron worker tries it again on the next tick. */
export async function retryPublish(input: { id: string }): Promise<ActionResult> {
  const { supabase, user } = await authed()
  if (!user) return { success: false, error: 'Not authenticated' }

  const { error } = await supabase
    .from('posts')
    .update({
      status: 'scheduled',
      scheduled_for: new Date().toISOString(),
      publish_attempts: 0,
      publish_error: null,
    })
    .eq('id', input.id)
    .eq('user_id', user.id)

  if (error) {
    console.error('[retryPublish]', error)
    return { success: false, error: 'Could not retry the post.' }
  }
  revalidatePath('/dashboard/calendar')
  revalidatePath('/dashboard')
  return { success: true }
}

/** Publish straight to LinkedIn now via the stored token. */
export async function publishPost(input: {
  id: string
  content: string
}): Promise<ActionResult<{ urn: string }>> {
  const { user } = await authed()
  if (!user) return { success: false, error: 'Not authenticated' }

  const result = await publishStoredPost({ userId: user.id, postId: input.id, content: input.content })
  if (!result.ok) return { success: false, error: result.error }

  revalidatePath('/dashboard')
  return { success: true, data: { urn: result.urn } }
}

export async function deletePost(input: { id: string }): Promise<ActionResult> {
  const { supabase, user } = await authed()
  if (!user) return { success: false, error: 'Not authenticated' }
  const { error } = await supabase.from('posts').delete().eq('id', input.id).eq('user_id', user.id)
  if (error) return { success: false, error: 'Could not delete the post.' }
  revalidatePath('/dashboard')
  return { success: true }
}
