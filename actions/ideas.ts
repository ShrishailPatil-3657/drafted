'use server'

import { cookies } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { generatePost } from '@/lib/ai/client'
import { getMonthlyUsage, BETA_ENDED_MESSAGE } from '@/lib/usage'
import type { GeneratedVoiceProfile } from '@/types/voice'
import type { PostAngle } from '@/lib/create/angles'

export type PostIdea = {
  title: string
  hook: string
  angle: Exclude<PostAngle, 'other'>
  trending: boolean
}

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

async function fetchHNHeadlines(query: string): Promise<string[]> {
  try {
    const res = await fetch(
      `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(query)}&tags=story&hitsPerPage=6`,
      { next: { revalidate: 3600 } }
    )
    if (!res.ok) return []
    const json = (await res.json()) as { hits?: { title?: string }[] }
    return (json.hits ?? [])
      .map((h) => h.title?.trim())
      .filter((t): t is string => Boolean(t))
      .slice(0, 5)
  } catch {
    return []
  }
}

async function fetchGoogleNewsHeadlines(query: string): Promise<string[]> {
  try {
    const res = await fetch(
      `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=en-US&gl=US&ceid=US:en`,
      { next: { revalidate: 3600 } }
    )
    if (!res.ok) return []
    const xml = await res.text()
    const matches = [...xml.matchAll(/<title>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/g)]
    return matches
      .map((m) => m[1]?.trim())
      .filter((t): t is string => Boolean(t))
      .slice(1, 7) // skip first item — it's the feed title
  } catch {
    return []
  }
}

export async function generatePostIdeas(): Promise<ActionResult<PostIdea[]>> {
  const { supabase, user } = await authed()
  if (!user) return { success: false, error: 'Not authenticated' }

  const [profileResult, memoryResult, recentResult] = await Promise.all([
    supabase
      .from('voice_profiles')
      .select('generated_profile')
      .eq('user_id', user.id)
      .single(),
    supabase
      .from('founder_memory')
      .select('beliefs, anti_beliefs, recurring_themes, founder_type, story_vault')
      .eq('user_id', user.id)
      .single(),
    supabase
      .from('posts')
      .select('source_idea')
      .eq('user_id', user.id)
      .not('source_idea', 'is', null)
      .order('created_at', { ascending: false })
      .limit(12),
  ])

  const profile = profileResult.data?.generated_profile as GeneratedVoiceProfile | null
  const memory = memoryResult.data
  const recentIdeas = (recentResult.data ?? [])
    .map((p) => p.source_idea)
    .filter((s): s is string => Boolean(s))

  // Build search query from founder's context
  const topicParts: string[] = [
    ...((memory?.recurring_themes as string[] | null) ?? []).slice(0, 2),
    (profile?.voice?.audience ?? [])[0] ?? '',
    (profile?.company?.description ?? '').split(' ').slice(0, 4).join(' '),
  ].filter(Boolean)
  const searchQuery = topicParts.slice(0, 4).join(' ') || 'startup founder B2B'

  // Fetch trends in parallel, fail silently
  const [hnResults, gnResults] = await Promise.allSettled([
    fetchHNHeadlines(searchQuery),
    fetchGoogleNewsHeadlines(searchQuery),
  ])
  const hnHeadlines = hnResults.status === 'fulfilled' ? hnResults.value : []
  const gnHeadlines = gnResults.status === 'fulfilled' ? gnResults.value : []
  const allTrends = [...hnHeadlines, ...gnHeadlines].slice(0, 8)

  // Build context blocks
  const founderName = profile?.founder?.name ?? 'this founder'
  const founderRole = profile?.founder?.role ?? 'founder'
  const company = profile?.company?.name ?? ''
  const description = profile?.company?.description ?? ''
  const styleDescriptors = (profile?.voice?.style_descriptors ?? []).join(', ')
  const audience = (profile?.voice?.audience ?? []).join(', ')
  const beliefs = ((memory?.beliefs as string[] | null) ?? []).slice(0, 5).join('; ')
  const antiBeliefs = ((memory?.anti_beliefs as string[] | null) ?? []).slice(0, 4).join('; ')
  const themes = ((memory?.recurring_themes as string[] | null) ?? []).slice(0, 5).join(', ')

  // Story vault context for personal ideas
  type StoryVault = { first_customer?: string | null; first_hire?: string | null; biggest_mistake?: string | null; pivot_moment?: string | null }
  const vault = (memory?.story_vault ?? {}) as StoryVault
  const storyContext = [
    vault.first_customer && `First customer story: ${vault.first_customer}`,
    vault.biggest_mistake && `Biggest mistake: ${vault.biggest_mistake}`,
    vault.pivot_moment && `Pivot moment: ${vault.pivot_moment}`,
    vault.first_hire && `First hire: ${vault.first_hire}`,
  ].filter(Boolean).join('\n')

  const recentIdeasBlock = recentIdeas.length > 0
    ? recentIdeas.map((i) => `- ${i}`).join('\n')
    : '- No posts yet'

  const trendsBlock = allTrends.length > 0
    ? allTrends.map((t) => `- ${t}`).join('\n')
    : '- No trend data available'

  const systemPrompt = `You are a LinkedIn content strategist who deeply understands B2B founders. Generate post ideas that are specific, opinionated, and grounded in real founder experience — never generic LinkedIn advice.

Valid angles (use ONLY these exact strings): raw, story, lesson, hot_take, playbook, win

Return ONLY a valid JSON array — no markdown fences, no explanation, no commentary.`

  const prompt = `Generate exactly 8 LinkedIn post ideas for this founder — split into two groups of 4.

FOUNDER: ${founderName}, ${founderRole}${company ? ` at ${company}` : ''}${description ? ` — ${description}` : ''}
VOICE: ${styleDescriptors || 'direct, human, founder-to-founder'}
AUDIENCE: ${audience || 'B2B founders and operators'}
CORE BELIEFS: ${beliefs || 'not specified yet'}
WHAT THEY PUSH BACK AGAINST: ${antiBeliefs || 'not specified yet'}
RECURRING THEMES: ${themes || 'not specified yet'}
${storyContext ? `\nKEY STORIES & MILESTONES:\n${storyContext}` : ''}

ALREADY POSTED ABOUT (don't repeat):
${recentIdeasBlock}

TRENDING IN THEIR INDUSTRY RIGHT NOW:
${trendsBlock}

━━━ GROUP 1: 4 TREND-BASED IDEAS (trending: true) ━━━
Each of these must be grounded in one of the trending headlines above.
Not just "here's what's happening" — but ${founderName}'s specific, opinionated take on it.
What does this trend mean for their company, their customers, or their beliefs?
Use angles: hot_take, lesson, or story. Mix them.

━━━ GROUP 2: 4 PERSONAL IDEAS (trending: false) ━━━
Each of these must come from ${founderName}'s own company story, domain expertise, or lived experience.
Draw from their beliefs, recurring themes, story vault, and what they uniquely know.
Ideas like: a mistake they made, a counterintuitive lesson from building their product, a bold take on their industry, a "how we actually do X" post.
Use angles: story, lesson, playbook, or win. Mix them.

RULES FOR ALL 8 IDEAS:
- Every idea must feel specific to ${founderName} — if another founder could say it, it's not specific enough
- Hooks must be opening lines a founder would actually publish — direct, no fluff, no "I realized" or "Here's the thing"
- No repeating topics from the "already posted" list above

Return ONLY this JSON array (8 items, trend-based first):
[
  {"title": "5-10 word topic", "hook": "compelling opening line", "angle": "hot_take", "trending": true},
  ...
]`

  try {
    const raw = await generatePost(prompt, systemPrompt)
    const cleaned = raw.trim().replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '')

    const parsed = JSON.parse(cleaned) as unknown[]
    const ideas: PostIdea[] = parsed
      .filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null)
      .map((item) => ({
        title: typeof item.title === 'string' ? item.title.trim() : 'Post idea',
        hook: typeof item.hook === 'string' ? item.hook.trim() : '',
        angle: (['raw', 'story', 'lesson', 'hot_take', 'playbook', 'win'].includes(item.angle as string)
          ? item.angle
          : 'raw') as Exclude<PostAngle, 'other'>,
        trending: item.trending === true,
      }))
      .slice(0, 8)

    return { success: true, data: ideas }
  } catch {
    return { success: false, error: 'Could not generate ideas. Try again.' }
  }
}

export async function saveIdea(input: {
  title: string
  hook: string
  angle: string
}): Promise<ActionResult> {
  const { supabase, user } = await authed()
  if (!user) return { success: false, error: 'Not authenticated' }

  const usage = await getMonthlyUsage(supabase, user.id, user.email)
  if (usage.betaExpired) return { success: false, error: BETA_ENDED_MESSAGE }

  const { error } = await supabase.from('posts').insert({
    user_id: user.id,
    source_idea: input.title,
    content: input.hook,
    angle: input.angle,
    status: 'idea',
  })

  if (error) return { success: false, error: 'Could not save idea. Try again.' }

  revalidatePath('/dashboard/ideas')
  return { success: true }
}
