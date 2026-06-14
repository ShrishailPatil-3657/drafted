'use server'

import { cookies } from 'next/headers'
import { after } from 'next/server'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import {
  detectMentions,
  enrichVoiceProfileFromFeedback,
  generateDistinctPosts,
  generateFollowupQuestion,
  generatePostVariations,
  generatePostVariationsWithMemory,
  generateClarificationQuestions,
  extractStory,
  extractBeliefs,
  extractEmotion,
  extractTension,
  extractStoryVaultUpdates,
  extractThemesAndPhrases,
  runVoiceAgent,
  measureSpecificity,
  detectAIFluff,
  scoreFounderRecognition,
  refinePostText,
  type FeedbackLearnings,
} from '@/lib/ai/client'
import { getFounderMemory, upsertFounderMemory, upsertVoiceMetrics, savePostAnalytics } from '@/actions/memory'
import type { FounderMemory, PreGenerationContext } from '@/types/voice'
import { getMonthlyUsage, isAtIdeaLimit, isAtPostLimit, BETA_ENDED_MESSAGE } from '@/lib/usage'
import { sendPushToUser } from '@/lib/push/send'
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
): Promise<{ profile: GeneratedVoiceProfile | null; feedbackLearnings: FeedbackLearnings | null; postFooter: string | null }> {
  const { data } = await supabase
    .from('voice_profiles')
    .select('generated_profile, feedback_learnings, post_footer')
    .eq('user_id', userId)
    .maybeSingle()
  return {
    profile: (data?.generated_profile as GeneratedVoiceProfile | null) ?? null,
    feedbackLearnings: (data?.feedback_learnings as FeedbackLearnings | null) ?? null,
    postFooter: data?.post_footer ?? null,
  }
}

function appendFooter(content: string, footer: string | null | undefined): string {
  if (!footer?.trim()) return content
  return `${content}\n\n${footer.trim()}`
}

async function fetchGoodPosts(
  client: ReturnType<typeof createAdminClient> | Awaited<ReturnType<typeof createClient>>,
  userId: string,
  limit = 10
): Promise<string[]> {
  const { data } = await client
    .from('posts')
    .select('content')
    .eq('user_id', userId)
    .eq('quality_signal', 'good')
    .order('published_at', { ascending: false })
    .limit(limit)
  return (data ?? []).map((p) => p.content).filter(Boolean)
}

function textSimilarity(a: string, b: string): number {
  if (a === b) return 1
  const la = a.length
  const lb = b.length
  if (la === 0 && lb === 0) return 1
  if (la === 0 || lb === 0) return 0
  // Two-row Levenshtein to keep memory minimal.
  let prev = Array.from({ length: lb + 1 }, (_, i) => i)
  for (let i = 1; i <= la; i++) {
    const curr = [i]
    for (let j = 1; j <= lb; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      curr[j] = Math.min(prev[j]! + 1, curr[j - 1]! + 1, prev[j - 1]! + cost)
    }
    prev = curr
  }
  return 1 - prev[lb]! / Math.max(la, lb)
}

/** Step 2: up to 2 emotional/tension clarification questions using the V1 agent pipeline. */
export async function generateFollowup(input: {
  idea: string
  angle: string
}): Promise<ActionResult<{ question: string; questions: string[] }>> {
  const { supabase, user } = await authed()
  if (!user) return { success: false, error: 'Not authenticated' }
  if (!input.idea.trim()) return { success: false, error: 'Tell me your idea first.' }

  try {
    const [story, emotions, tension] = await Promise.all([
      extractStory(input.idea),
      extractEmotion(input.idea),
      extractTension(input.idea),
    ])
    const questions = await generateClarificationQuestions(input.idea, story, emotions, tension)
    // Fall back to the original single-question generator if agents return nothing
    const fallback = !questions.length
      ? await generateFollowupQuestion({ idea: input.idea, angle: input.angle, profile: null })
          .then((q) => [q])
          .catch(() => [])
      : []
    const final = questions.length ? questions : fallback
    return { success: true, data: { question: final[0] ?? '', questions: final } }
  } catch (err) {
    console.error('[generateFollowup]', err)
    return { success: false, error: 'Could not think of a follow-up. Try generating directly.' }
  }
}

/** Step 3: three distinct takes using the V1 parallel agent pipeline. */
export async function generateVariations(input: {
  idea: string
  angle: string
  /** Custom angle description — used when angle is "other". */
  customAngle?: string
  followupQuestion?: string
  followupAnswer?: string
  followupAnswers?: string[]
  feedback?: string
  previous?: string[]
}): Promise<ActionResult<{ variations: string[] }>> {
  const { supabase, user } = await authed()
  if (!user) return { success: false, error: 'Not authenticated' }
  if (!input.idea.trim()) return { success: false, error: 'Tell me your idea first.' }

  const usage = await getMonthlyUsage(supabase, user.id, user.email)
  if (usage.betaExpired) return { success: false, error: BETA_ENDED_MESSAGE }

  try {
    // Load voice profile, memory, and example posts in parallel with Layer 1 extraction
    const [[{ profile, feedbackLearnings, postFooter }, examplePosts, founderMemory], [story, beliefs, emotions, tension]] =
      await Promise.all([
        Promise.all([
          loadVoiceProfile(supabase, user.id),
          fetchGoodPosts(supabase, user.id, 10),
          getFounderMemory(),
        ]),
        Promise.all([
          extractStory(input.idea),
          extractBeliefs(input.idea, []),
          extractEmotion(input.idea),
          extractTension(input.idea),
        ]),
      ])

    const preGenContext: PreGenerationContext = {
      story,
      beliefs: beliefs.beliefs,
      emotions,
      themes: founderMemory?.recurring_themes ?? [],
      voice_signals: [],
    }

    const followupAnswers = input.followupAnswers?.length
      ? input.followupAnswers
      : input.followupAnswer
        ? [input.followupAnswer]
        : []

    const variations = await generatePostVariationsWithMemory({
      rawThought: input.idea,
      angle: input.angle,
      angleOverride: input.angle === 'other' && input.customAngle?.trim() ? input.customAngle.trim() : undefined,
      followupAnswers,
      feedback: input.feedback,
      previous: input.previous,
      profile,
      feedbackLearnings,
      examplePosts,
      founderMemory,
      preGenContext,
    })

    if (variations.length === 0) return { success: false, error: 'Generation came back empty. Try again.' }

    const variationsWithFooter = variations.map((v) => appendFooter(v, postFooter))

    // Fire-and-forget: update voice metrics + beliefs + story vault from this thought
    const userId = user.id
    const memoryVault = founderMemory?.story_vault ?? {
      first_customer: null,
      first_hire: null,
      biggest_mistake: null,
      pivot_moment: null,
    }
    const existingThemes = founderMemory?.recurring_themes ?? []
    after(async () => {
      const [voiceMetrics, storyVaultUpdates, themesAndPhrases] = await Promise.all([
        runVoiceAgent(input.idea, preGenContext, null),
        extractStoryVaultUpdates(input.idea, memoryVault),
        extractThemesAndPhrases(input.idea, existingThemes),
      ])
      await Promise.all([
        upsertVoiceMetrics(voiceMetrics),
        upsertFounderMemory({
          beliefs: beliefs.beliefs,
          anti_beliefs: beliefs.anti_beliefs,
          recurring_themes: themesAndPhrases.themes,
          founder_dictionary: themesAndPhrases.phrases,
          ...(Object.keys(storyVaultUpdates).length > 0 && {
            story_vault: { ...memoryVault, ...storyVaultUpdates },
          }),
        }),
      ])
    })

    return { success: true, data: { variations: variationsWithFooter } }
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
    // Load context + run Layer 1 extraction in parallel
    const [[vpResult, memResult, examplePosts], [story, beliefs, emotions, tension]] = await Promise.all([
      Promise.all([
        admin.from('voice_profiles').select('generated_profile, feedback_learnings, post_footer').eq('user_id', userId).maybeSingle(),
        admin.from('founder_memory').select('*').eq('user_id', userId).maybeSingle(),
        fetchGoodPosts(admin, userId, 10),
      ]),
      Promise.all([
        extractStory(rawText),
        extractBeliefs(rawText, []),
        extractEmotion(rawText),
        extractTension(rawText),
      ]),
    ])

    const profile = (vpResult.data?.generated_profile as GeneratedVoiceProfile | null) ?? null
    const feedbackLearnings = (vpResult.data?.feedback_learnings as FeedbackLearnings | null) ?? null
    const postFooter = vpResult.data?.post_footer ?? null
    const founderMemory = memResult.data
      ? ({
          beliefs: (memResult.data.beliefs as string[]) ?? [],
          anti_beliefs: (memResult.data.anti_beliefs as string[]) ?? [],
          recurring_themes: (memResult.data.recurring_themes as string[]) ?? [],
          story_vault: (memResult.data.story_vault as FounderMemory['story_vault']) ?? { first_customer: null, first_hire: null, biggest_mistake: null, pivot_moment: null },
          founder_dictionary: (memResult.data.founder_dictionary as Record<string, number>) ?? {},
          founder_type: memResult.data.founder_type ?? null,
        } as FounderMemory)
      : null

    const preGenContext: PreGenerationContext = {
      story,
      beliefs: beliefs.beliefs,
      emotions,
      themes: founderMemory?.recurring_themes ?? [],
      voice_signals: [],
    }

    // Voice agent update + belief/story vault/theme extraction (runs concurrently with generation)
    const currentVault = founderMemory?.story_vault ?? {
      first_customer: null,
      first_hire: null,
      biggest_mistake: null,
      pivot_moment: null,
    }
    const existingThemes = founderMemory?.recurring_themes ?? []
    const voiceMetricsPromise = runVoiceAgent(rawText, preGenContext, null)
    const storyVaultPromise = extractStoryVaultUpdates(rawText, currentVault)
    const themesAndPhrasesPromise = extractThemesAndPhrases(rawText, existingThemes)

    // Generate 3 distinct posts using V1 pipeline
    const ANGLES = ['story', 'lesson', 'hot_take'] as const
    const [post1, post2, post3] = await Promise.all(
      ANGLES.map((angle) =>
        generatePostVariationsWithMemory({
          rawThought: rawText,
          angle,
          profile,
          feedbackLearnings,
          examplePosts,
          founderMemory,
          preGenContext,
        }).then((vars) => ({ angle, content: vars[0] ?? '' }))
      )
    )

    const rawPosts = [post1, post2, post3].filter((p): p is NonNullable<typeof p> => Boolean(p?.content.trim()))
    if (rawPosts.length === 0) throw new Error('generation returned no posts')

    // Specificity + fluff detection in parallel for all posts, then score the
    // final content for voice recognition so every post carries a real score
    // from birth (read back verbatim on the Posts page — no proxy).
    const cleanedPosts = await Promise.all(
      rawPosts.map(async (p) => {
        const [specificity, fluff] = await Promise.all([
          measureSpecificity(rawText, p.content),
          detectAIFluff(p.content),
        ])
        const content = appendFooter(fluff.clean, postFooter)
        const recognition = await scoreFounderRecognition(content, profile, founderMemory)
        return { ...p, content, specificity, recognition }
      })
    )

    const { data: insertedPosts, error: insErr } = await admin
      .from('posts')
      .insert(
        cleanedPosts.map((p) => ({
          user_id: userId,
          capture_id: captureId,
          content: p.content,
          original_content: p.content,
          angle: p.angle,
          source_idea: rawText,
          status: 'review',
        }))
      )
      .select('id')
    if (insErr) throw insErr

    // Invalidate the dashboard cache so the sidebar review badge updates immediately
    revalidatePath('/dashboard')
    revalidatePath('/dashboard/posts')

    // Track beta event if user is a beta tester
    if (insertedPosts?.length) {
      const { data: sub } = await admin
        .from('subscriptions')
        .select('is_beta')
        .eq('user_id', userId)
        .maybeSingle()
      if (sub?.is_beta) {
        const { trackBetaEvent } = await import('@/actions/beta')
        trackBetaEvent(userId, 'post_generated', {
          post_ids: insertedPosts.map((r) => r.id),
          count: insertedPosts.length,
        }).catch(() => {})
      }
    }

    // Save post_analytics rows with specificity scores
    if (insertedPosts) {
      await Promise.all(
        insertedPosts.map((row, i) =>
          admin.from('post_analytics').insert({
            post_id: row.id,
            user_id: userId,
            recognition_score: cleanedPosts[i]?.recognition ?? null,
            specificity_survival: cleanedPosts[i]?.specificity ?? null,
            original_draft: cleanedPosts[i]?.content ?? null,
          })
        )
      )
    }

    // Update voice metrics + memory async after capture completes
    const [voiceMetrics, storyVaultUpdates, themesAndPhrases] = await Promise.all([
      voiceMetricsPromise,
      storyVaultPromise,
      themesAndPhrasesPromise,
    ])

    // Deduplicate accumulated themes
    const mergedThemes = dedupe([...(founderMemory?.recurring_themes ?? []), ...themesAndPhrases.themes])
    // Merge dictionary counts
    const mergedDictionary = mergeDictionary(founderMemory?.founder_dictionary ?? {}, themesAndPhrases.phrases)

    await Promise.all([
      admin.from('voice_profiles').update({ ...voiceMetrics, updated_at: new Date().toISOString() }).eq('user_id', userId),
      admin.from('founder_memory').upsert({
        user_id: userId,
        beliefs: dedupe([...(founderMemory?.beliefs ?? []), ...beliefs.beliefs]),
        anti_beliefs: dedupe([...(founderMemory?.anti_beliefs ?? []), ...beliefs.anti_beliefs]),
        recurring_themes: mergedThemes,
        story_vault: { ...currentVault, ...storyVaultUpdates },
        founder_dictionary: mergedDictionary,
        founder_type: founderMemory?.founder_type ?? null,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'user_id' }),
    ])

    await admin
      .from('captures')
      .update({ status: 'ready', updated_at: new Date().toISOString() })
      .eq('id', captureId)

    // Ping any devices the founder left behind. Never let a push failure mark
    // the capture as failed — the posts are already saved.
    if (insertedPosts?.length) {
      const count = insertedPosts.length
      await sendPushToUser(userId, {
        title: 'Your posts are ready',
        body: `${count} draft${count === 1 ? '' : 's'} waiting in Review`,
        url: '/dashboard/posts?tab=needs-review',
      }).catch((err) => console.error('[runCaptureGeneration:push]', err))
    }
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

  const usage = await getMonthlyUsage(supabase, user.id, user.email)
  if (usage.betaExpired) return { success: false, error: BETA_ENDED_MESSAGE }
  if (isAtIdeaLimit(usage)) {
    return {
      success: false,
      error: `You've used all ${usage.ideasLimit} ideas this month. Resets on the 1st.`,
    }
  }
  if (isAtPostLimit(usage)) {
    return {
      success: false,
      error: `You've hit the ${usage.postsLimit} post limit for this month. Resets on the 1st.`,
    }
  }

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

  const usage = await getMonthlyUsage(supabase, user.id, user.email)
  if (usage.betaExpired) return { success: false, error: BETA_ENDED_MESSAGE }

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
    const { profile, postFooter } = await loadVoiceProfile(supabase, user.id)
    const [generated] = await generateDistinctPosts({ idea, profile, angles: [input.angle] })
    const raw = generated?.content?.trim()
    if (!raw) return { success: false, error: 'Rework came back empty. Try again.' }
    const content = appendFooter(raw, postFooter)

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
  rating?: number
}): Promise<ActionResult> {
  const { supabase, user } = await authed()
  if (!user) return { success: false, error: 'Not authenticated' }
  const { error } = await supabase.from('generation_feedback').insert({
    user_id: user.id,
    variation_text: input.variationText,
    angle: input.angle ?? null,
    idea: input.idea ?? null,
    reason: input.reason ?? null,
    user_rating: input.rating ?? null,
  })
  if (error) {
    console.error('[recordDislike]', error)
    return { success: false, error: 'Could not save that.' }
  }
  // High-signal extremes trigger immediate enrichment
  if (input.rating !== undefined && (input.rating <= 3 || input.rating >= 9)) {
    const userId = user.id
    after(() => runVoiceEnrichment(userId))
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
    const { profile, postFooter } = await loadVoiceProfile(supabase, user.id)
    const content = await refinePostText({ content: input.content, instruction: input.instruction, profile, postFooter })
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

  // For new posts only, enforce beta-expiry + the monthly idea limit.
  if (!input.id) {
    const usage = await getMonthlyUsage(supabase, user.id, user.email)
    if (usage.betaExpired) return { success: false, error: BETA_ENDED_MESSAGE }
    if (isAtIdeaLimit(usage)) {
      return {
        success: false,
        error: `You've used all ${usage.ideasLimit} ideas this month. Resets on the 1st.`,
      }
    }
    if (isAtPostLimit(usage)) {
      return {
        success: false,
        error: `You've hit the ${usage.postsLimit} post limit for this month. Resets on the 1st.`,
      }
    }
  }

  const query = input.id
    ? supabase.from('posts').update(fields).eq('id', input.id).eq('user_id', user.id).select().single()
    : supabase
        .from('posts')
        .insert({
          ...fields,
          user_id: user.id,
          status: 'draft',
          original_content: fields.content ?? '',
        })
        .select()
        .single()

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
  rating?: number
  feedbackText?: string
}): Promise<ActionResult<{ post: Post }>> {
  const { supabase, user } = await authed()
  if (!user) return { success: false, error: 'Not authenticated' }
  if (new Date(input.scheduledFor).getTime() <= Date.now()) {
    return { success: false, error: 'Pick a time in the future.' }
  }

  const usage = await getMonthlyUsage(supabase, user.id, user.email)
  if (usage.betaExpired) return { success: false, error: BETA_ENDED_MESSAGE }

  const { data, error } = await supabase
    .from('posts')
    .update({
      content: input.content,
      status: 'scheduled',
      scheduled_for: input.scheduledFor,
      user_rating: input.rating ?? null,
      feedback_text: input.feedbackText ?? null,
    })
    .eq('id', input.id)
    .eq('user_id', user.id)
    .select()
    .single()

  if (error || !data) {
    console.error('[schedulePost]', error)
    return { success: false, error: 'Could not schedule the post.' }
  }

  if (input.rating !== undefined && (input.rating <= 3 || input.rating >= 9)) {
    const userId = user.id
    after(() => runVoiceEnrichment(userId))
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

export async function movePostToDraft(input: { id: string }): Promise<ActionResult> {
  const { supabase, user } = await authed()
  if (!user) return { success: false, error: 'Not authenticated' }

  const { error } = await supabase
    .from('posts')
    .update({ status: 'draft', updated_at: new Date().toISOString() })
    .eq('id', input.id)
    .eq('user_id', user.id)

  if (error) {
    console.error('[movePostToDraft]', error)
    return { success: false, error: 'Could not save as draft.' }
  }
  revalidatePath('/dashboard/posts')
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
  rating?: number
  feedbackText?: string
}): Promise<ActionResult<{ urn: string }>> {
  const { supabase, user } = await authed()
  if (!user) return { success: false, error: 'Not authenticated' }

  const usage = await getMonthlyUsage(supabase, user.id, user.email)
  if (usage.betaExpired) return { success: false, error: BETA_ENDED_MESSAGE }

  // Fetch original content to compute edit diff before publishing
  const { data: postData } = await supabase
    .from('posts')
    .select('original_content, quality_signal')
    .eq('id', input.id)
    .eq('user_id', user.id)
    .single()

  // Attempt LinkedIn publish (best-effort — DB update happens regardless)
  const result = await publishStoredPost({ userId: user.id, postId: input.id, content: input.content })

  // Always mark as published in the DB, even if LinkedIn publishing failed/skipped
  if (!result.ok) {
    await supabase
      .from('posts')
      .update({
        content: input.content,
        status: 'published',
        published_at: new Date().toISOString(),
        publish_error: result.error,
      })
      .eq('id', input.id)
      .eq('user_id', user.id)
  }

  // Save user rating + feedback text if provided
  if (input.rating !== undefined || input.feedbackText !== undefined) {
    await supabase
      .from('posts')
      .update({
        user_rating: input.rating ?? null,
        feedback_text: input.feedbackText ?? null,
      })
      .eq('id', input.id)
      .eq('user_id', user.id)

    if (input.rating !== undefined && (input.rating <= 3 || input.rating >= 9)) {
      const userId = user.id
      after(() => runVoiceEnrichment(userId))
    }
  }

  // Auto-signal: if published content is ≥90% similar to the original, it's a good post.
  if (postData?.original_content && postData.quality_signal === null) {
    const similarity = textSimilarity(postData.original_content, input.content)
    if (similarity >= 0.9) {
      await supabase
        .from('posts')
        .update({ quality_signal: 'good' })
        .eq('id', input.id)
        .eq('user_id', user.id)
    }
  }

  // Track edit diff + first_draft_accepted in post_analytics (fire-and-forget)
  if (postData?.original_content) {
    const originalDraft = postData.original_content
    const postId = input.id
    const finalContent = input.content
    const firstDraftAccepted = textSimilarity(originalDraft, finalContent) >= 0.95
    after(async () => {
      const editDiff = computeEditDiff(originalDraft, finalContent)
      await savePostAnalytics(postId, { edit_diff: editDiff, final_content: finalContent, first_draft_accepted: firstDraftAccepted })
    })
  }

  revalidatePath('/dashboard')
  revalidatePath('/dashboard/posts')
  return { success: true, data: { urn: result.ok ? result.urn : '' } }
}

/** Get a real-time recognition score for a post being edited. */
export async function getRecognitionScore(input: {
  postId: string
  content: string
}): Promise<ActionResult<{ score: number }>> {
  const { supabase, user } = await authed()
  if (!user) return { success: false, error: 'Not authenticated' }

  try {
    const [{ profile }, founderMemory] = await Promise.all([
      loadVoiceProfile(supabase, user.id),
      getFounderMemory(),
    ])
    const score = await scoreFounderRecognition(input.content, profile, founderMemory)
    // Persist in the background
    after(() => savePostAnalytics(input.postId, { recognition_score: score }))
    return { success: true, data: { score } }
  } catch (err) {
    console.error('[getRecognitionScore]', err)
    return { success: false, error: 'Could not score the post.' }
  }
}

function computeEditDiff(
  original: string,
  final: string
): { hook_changed: boolean; words_replaced: number; shortened: boolean; emotion_added: boolean } {
  const origLines = original.split('\n')
  const finalLines = final.split('\n')
  const hookChanged = (origLines[0] ?? '').trim() !== (finalLines[0] ?? '').trim()

  const origWords = original.split(/\s+/).filter(Boolean)
  const finalWords = final.split(/\s+/).filter(Boolean)
  const shortened = finalWords.length < origWords.length

  // Rough word-level diff count
  const origSet = new Set(origWords.map((w) => w.toLowerCase()))
  const finalSet = new Set(finalWords.map((w) => w.toLowerCase()))
  const wordsReplaced = [...finalSet].filter((w) => !origSet.has(w)).length

  // Heuristic: check if emotional words were added
  const EMOTION_WORDS = ['fear', 'scared', 'terrified', 'excited', 'frustrated', 'angry', 'relieved', 'proud', 'ashamed', 'anxious', 'worried', 'confident', 'uncertain', 'love', 'hate', 'overwhelmed']
  const origEmotions = new Set(origWords.filter((w) => EMOTION_WORDS.includes(w.toLowerCase())))
  const finalEmotions = new Set(finalWords.filter((w) => EMOTION_WORDS.includes(w.toLowerCase())))
  const emotionAdded = [...finalEmotions].some((w) => !origEmotions.has(w))

  return { hook_changed: hookChanged, words_replaced: wordsReplaced, shortened, emotion_added: emotionAdded }
}

async function runVoiceEnrichment(userId: string): Promise<void> {
  const admin = createAdminClient()
  try {
    const [goodResult, badResult, highRatedResult, lowRatedResult, dislikesResult, ratedDislikesResult, vpResult] = await Promise.all([
      admin
        .from('posts')
        .select('content')
        .eq('user_id', userId)
        .eq('quality_signal', 'good')
        .order('published_at', { ascending: false })
        .limit(20),
      admin
        .from('posts')
        .select('content')
        .eq('user_id', userId)
        .eq('quality_signal', 'bad')
        .limit(20),
      admin
        .from('posts')
        .select('content')
        .eq('user_id', userId)
        .gte('user_rating', 7)
        .order('updated_at', { ascending: false })
        .limit(15),
      admin
        .from('posts')
        .select('content')
        .eq('user_id', userId)
        .lte('user_rating', 4)
        .order('updated_at', { ascending: false })
        .limit(10),
      admin
        .from('generation_feedback')
        .select('variation_text')
        .eq('user_id', userId)
        .is('user_rating', null)
        .order('created_at', { ascending: false })
        .limit(20),
      admin
        .from('generation_feedback')
        .select('variation_text, user_rating')
        .eq('user_id', userId)
        .not('user_rating', 'is', null)
        .order('created_at', { ascending: false })
        .limit(20),
      admin.from('voice_profiles').select('feedback_learnings').eq('user_id', userId).maybeSingle(),
    ])

    const goodPosts = (goodResult.data ?? []).map((p) => p.content).filter(Boolean)
    const badPosts = (badResult.data ?? []).map((p) => p.content).filter(Boolean)
    const highRatedPosts = (highRatedResult.data ?? []).map((p) => p.content).filter(Boolean)
    const lowRatedApprovedPosts = (lowRatedResult.data ?? []).map((p) => p.content).filter(Boolean)
    const dislikes = (dislikesResult.data ?? []).map((p) => p.variation_text).filter(Boolean)
    const ratedDislikes = (ratedDislikesResult.data ?? [])
      .filter((p) => p.variation_text && p.user_rating !== null)
      .map((p) => ({ text: p.variation_text, rating: p.user_rating as number }))
    const currentLearnings = vpResult.data?.feedback_learnings
      ? JSON.stringify(vpResult.data.feedback_learnings)
      : null

    const learnings = await enrichVoiceProfileFromFeedback({
      goodPosts,
      badPosts,
      dislikes,
      currentLearnings,
      highRatedPosts,
      lowRatedApprovedPosts,
      ratedDislikes,
    })

    await admin
      .from('voice_profiles')
      .update({ feedback_learnings: learnings, last_enriched_at: new Date().toISOString() })
      .eq('user_id', userId)
  } catch (err) {
    console.error('[runVoiceEnrichment]', err)
  }
}

export async function ratePost(input: {
  id: string
  signal: 'good' | 'bad'
}): Promise<ActionResult> {
  const { supabase, user } = await authed()
  if (!user) return { success: false, error: 'Not authenticated' }

  const { error } = await supabase
    .from('posts')
    .update({ quality_signal: input.signal })
    .eq('id', input.id)
    .eq('user_id', user.id)
    .eq('status', 'published')

  if (error) {
    console.error('[ratePost]', error)
    return { success: false, error: 'Could not save your rating.' }
  }

  const { count } = await supabase
    .from('posts')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', user.id)
    .not('quality_signal', 'is', null)

  if (count && count % 5 === 0) {
    const userId = user.id
    after(() => runVoiceEnrichment(userId))
  }

  revalidatePath('/dashboard')
  return { success: true }
}

// ─── Helpers (private) ────────────────────────────────────────────────────────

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

export async function deletePost(input: { id: string }): Promise<ActionResult> {
  const { supabase, user } = await authed()
  if (!user) return { success: false, error: 'Not authenticated' }
  const { error } = await supabase.from('posts').delete().eq('id', input.id).eq('user_id', user.id)
  if (error) return { success: false, error: 'Could not delete the post.' }
  revalidatePath('/dashboard')
  return { success: true }
}
