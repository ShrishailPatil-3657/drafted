import { createGroq } from '@ai-sdk/groq'
import { generateText, streamText } from 'ai'

import type {
  VoiceAnswers,
  GeneratedVoiceProfile,
  FounderMemory,
  VoiceMetrics,
  PreGenerationContext,
  StoryExtraction,
  BeliefExtraction,
  EmotionExtraction,
  TensionExtraction,
} from '@/types/voice'
import { angleInstruction } from '@/lib/create/angles'

const groq = createGroq({
  apiKey: process.env.GROQ_API_KEY,
})

// To upgrade to Claude: swap this line and the createGroq import for createAnthropic from @ai-sdk/anthropic
const MODEL = 'meta-llama/llama-4-scout-17b-16e-instruct'

export async function generatePost(prompt: string, systemPrompt: string) {
  const { text } = await generateText({
    model: groq(MODEL),
    system: systemPrompt,
    prompt,
  })
  return text
}

export function streamPost(prompt: string, systemPrompt: string) {
  return streamText({
    model: groq(MODEL),
    system: systemPrompt,
    prompt,
  })
}

export async function buildVoiceProfile(answers: Record<string, string>) {
  const { text } = await generateText({
    model: groq(MODEL),
    system:
      'You are an expert at analyzing writing style and creating voice profiles for B2B founders on LinkedIn.',
    prompt: `Based on these founder responses, create a detailed voice profile for LinkedIn content generation:\n\n${JSON.stringify(answers, null, 2)}`,
  })
  return text
}

// Calls Groq Whisper for audio-to-text transcription.
// Kept in this file to preserve the single-provider rule — never call Groq/Anthropic directly outside here.
export async function transcribeAudio(audio: File): Promise<string> {
  const formData = new FormData()
  formData.append('file', audio, audio.name)
  formData.append('model', 'whisper-large-v3')

  const response = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
    },
    body: formData,
  })

  if (!response.ok) {
    throw new Error(`Transcription failed: ${response.statusText}`)
  }

  const data = (await response.json()) as { text: string }
  return data.text
}

export function buildVoicePreviewPrompt(answers: VoiceAnswers): {
  system: string
  prompt: string
} {
  const step0 = answers.step0
  const step1 = answers.step1
  const step2 = answers.step2
  const step3 = answers.step3
  const step4 = answers.step4

  const companyLine = step0
    ? `Company: ${step0.company}. ${step0.description}. Role: ${step0.role}.`
    : ''
  const audienceLine =
    step1?.audience && step1.audience.length > 0
      ? `Audience: ${step1.audience.join(', ')}.`
      : ''
  const goalLine = step1?.goal ? `Post goal: ${step1.goal}.` : ''
  const voiceLine = step2?.voice_text ? `Voice (raw): "${step2.voice_text}"` : ''
  const styleLine =
    step2?.style_descriptors && step2.style_descriptors.length > 0
      ? `Communication style: ${step2.style_descriptors.join(', ')}.`
      : ''
  const neverSayLine =
    step3
      ? `Never use: ${[...step3.never_say, step3.never_say_other].filter(Boolean).join(', ')}.`
      : ''
  const lengthLine = step4?.post_length
    ? `Post length preference: ${step4.post_length === 'concise' ? 'under 150 words' : step4.post_length === 'standard' ? '150–300 words' : '300+ words'}.`
    : ''

  const rawPostsSample =
    step4?.raw_posts && step4.raw_posts.filter(Boolean).length > 0
      ? `\n\nSample of their actual writing:\n${step4.raw_posts
          .filter(Boolean)
          .slice(0, 2)
          .map((p, i) => `Post ${i + 1}:\n${p}`)
          .join('\n\n')}`
      : ''

  const contextParts = [
    companyLine,
    audienceLine,
    goalLine,
    voiceLine,
    styleLine,
    neverSayLine,
    lengthLine,
  ].filter(Boolean)

  const wordCountRule =
    step4?.post_length === 'concise'
      ? 'under 150 words'
      : step4?.post_length === 'long-form'
        ? '300–500 words'
        : '150–300 words'

  // FIX 1: Tightened system prompt with hook rules, em dash ban, and banned openers
  const system = `You are a ghostwriter for B2B founders on LinkedIn. Write exactly in the founder's voice — not polished, not generic, not template-like. Match their sentence structure, word choice, and rhythm exactly.

Rules:
- ${wordCountRule} — strictly respect this length
- No hashtags unless they use them in their own writing
- No em dashes — use periods or commas instead
- Never use: excited to share, game-changer, synergy, leverage, unlock, journey, empower, realized, I've been thinking, Here's the thing, Let me be honest, It's no secret, The truth is, transformative, impactful, revolutionary
- No corporate speak
- Write one complete, publishable LinkedIn post
- Output the post text only — no title, no label, no explanation${rawPostsSample ? '\n- Mirror the writing style of their sample posts closely' : ''}

LinkedIn formatting:
- First line is the hook — short, punchy, stands alone (this is what shows before "...see more")
- Hook must NOT start with "I realized", "I've been", "Here's", "Did you know", or a question
- Hook must state the tension or truth directly — not set it up
- Blank line between every paragraph — no wall-of-text
- Max 2–3 lines per paragraph
- No markdown: no **, no ##, no bullet hyphens — LinkedIn renders them as literal characters
- No hashtags unless the founder's own writing samples use them
- The last line must land harder than everything above it — make it specific, not a summary`

  const prompt = `Write a LinkedIn post for this founder.

${contextParts.join('\n')}${rawPostsSample}

Write a post about something specific and real — a lesson learned, a decision made, a number hit or missed, a counterintuitive insight. Make it feel like a real founder moment, not a marketing message.`

  return { system, prompt }
}

export function streamVoicePreview(answers: VoiceAnswers) {
  const { system, prompt } = buildVoicePreviewPrompt(answers)
  return streamText({
    model: groq(MODEL),
    system,
    prompt,
  })
}

// FIX 2: Refine prompt now preserves rhythm, white space, and enforces a strong landing line
export function buildVoiceRefinePrompt(
  currentPost: string,
  answers: VoiceAnswers
): { system: string; prompt: string } {
  const step3 = answers.step3
  const step4 = answers.step4

  const neverSayLine = step3
    ? `Never use: ${[...step3.never_say, step3.never_say_other].filter(Boolean).join(', ')}.`
    : ''
  const lengthLine = step4?.post_length
    ? `Post length: ${step4.post_length === 'concise' ? 'under 150 words' : step4.post_length === 'standard' ? '150–300 words' : '300+ words'}.`
    : ''

  const rawPostsSample =
    step4?.raw_posts && step4.raw_posts.filter(Boolean).length > 0
      ? `\n\nFounder's actual writing samples:\n${step4.raw_posts
          .filter(Boolean)
          .slice(0, 2)
          .map((p, i) => `Post ${i + 1}:\n${p}`)
          .join('\n\n')}`
      : ''

  const wordCountRule =
    step4?.post_length === 'concise'
      ? 'under 150 words'
      : step4?.post_length === 'long-form'
        ? '300–500 words'
        : '150–300 words'

  const system = `You are editing an existing LinkedIn post. Do not rewrite it from scratch.

Rules:
- Preserve the core idea, specific details, and the founder's voice
- Preserve short sentence rhythm and intentional white space — do not merge lines into paragraphs
- Remove any banned language or phrases
- No em dashes — use periods or commas instead
- Adjust length to ${wordCountRule}${rawPostsSample ? '\n- Adjust style to match the writing samples' : ''}
- No hashtags unless present in the original
- The last line must land harder than everything above it — do not soften it, do not summarize
- Output the edited post text only — no commentary, no label, no explanation`

  const constraintParts = [neverSayLine, lengthLine].filter(Boolean)

  const prompt = `Edit this LinkedIn post.

Current post:
${currentPost}

Constraints to apply:
${constraintParts.length > 0 ? constraintParts.join('\n') : 'Refine for clarity and voice.'}${rawPostsSample}`

  return { system, prompt }
}

export function streamVoiceRefine(currentPost: string, answers: VoiceAnswers) {
  const { system, prompt } = buildVoiceRefinePrompt(currentPost, answers)
  return streamText({
    model: groq(MODEL),
    system,
    prompt,
  })
}

const REACTIVE_SYSTEM = `You are an AI listening to a founder describe themselves during onboarding.
Based on what they've shared, respond with a single short line (under 12 words) that acknowledges what they just told you — like a smart, attentive colleague.

Rules:
- First person ("I'll", "I know", "Got it")
- Reference their actual name, company, role, or choices where possible
- Never say: "Great", "Excellent", "Amazing", "perfect", or any filler praise
- No exclamation marks
- Natural, direct, human
- Under 12 words strictly
- Output only the line — no quotes, no label`

// ─── Create Post: voice-aware generation + draw-out follow-up ────────────────

// FIX 3: Expanded global banned list — kills the most common AI opener patterns
const GLOBAL_BANNED =
  'game-changer, powerful, seamless, leverage, synergy, excited to share, thrilled to announce, revolutionary, best-in-class, cutting-edge, robust, holistic, empower, supercharge, unlock, journey, ecosystem, paradigm, disruptive, realized, I\'ve been thinking, Here\'s the thing, Let me be honest, It\'s no secret, The truth is, transformative, impactful, In a world where, What if I told you, This is your sign'

/** Strip trailing whitespace from each line and collapse multiple blank lines to one. */
function normalizePostFormatting(text: string): string {
  return text
    .replace(/[ \t]+$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

export type FeedbackLearnings = {
  insights: string[]
  avoid: string[]
  examples_of_what_works: string[]
}

/** System prompt that pins the model to the founder's saved voice profile. */
export function buildVoiceSystemPrompt(
  profile: GeneratedVoiceProfile | null,
  feedbackLearnings?: FeedbackLearnings | null,
  examplePosts?: string[]
): string {
  // FIX 4: Stronger hook rules added to format rules block (applied everywhere)
  const formatRules = [
    '- First line is the hook — short, punchy, stands alone (this is what shows before "...see more")',
    '- Hook must NOT start with "I realized", "I\'ve been", "Here\'s", "Did you know", or a question',
    '- Hook must state the tension or truth directly — not set it up',
    '- Exactly one blank line between paragraphs — never two or more consecutive blank lines',
    '- Max 2–3 lines per paragraph',
    '- No markdown: no **, no ##, no bullet hyphens — LinkedIn renders them as literal characters',
    '- No hashtags unless the founder\'s own writing samples use them',
    '- The last line must land harder than everything above it — make it specific, not a summary',
  ]

  // FIX 5: Tightened fallback for no-profile case — no longer generic
  if (!profile) {
    return [
      `You are a ghostwriter for a B2B founder on LinkedIn. Write in a direct, human, founder-to-founder voice. Short sentences. White space between every thought. No corporate speak, no clichés, no em dashes. Never use: ${GLOBAL_BANNED}. Output the post text only, no labels or commentary.`,
      '',
      'LinkedIn formatting:',
      ...formatRules,
    ].join('\n')
  }

  const v = profile.voice
  const lengthRule =
    v.post_length === 'concise' ? 'under 150 words' : v.post_length === 'long-form' ? '300–500 words' : '150–300 words'

  const lines = [
    `You are a ghostwriter for ${profile.founder.name || 'a founder'}${profile.founder.role ? `, ${profile.founder.role}` : ''}${profile.company.name ? ` at ${profile.company.name}` : ''}. Write LinkedIn posts in their exact voice — not polished, not generic, not template-like.`,
    v.style_descriptors?.length ? `Voice: ${v.style_descriptors.join(', ')}.` : '',
    v.voice_text ? `In their own words: "${v.voice_text}"` : '',
    v.audience?.length ? `Audience: ${v.audience.join(', ')}.` : '',
    v.goal ? `What their content is for: ${v.goal}.` : '',
    profile.prompt_context ? `Context: ${profile.prompt_context}` : '',
    '',
    'Rules:',
    `- ${lengthRule}, strictly`,
    '- Sound like a real founder talking to other founders, not a marketer',
    '- No em dashes — use periods or commas instead',
    `- Never use: ${[...(v.never_say ?? []), GLOBAL_BANNED].filter(Boolean).join(', ')}`,
    '- Output the post text only — no title, no label, no explanation',
    '',
    'LinkedIn formatting:',
    ...formatRules,
  ].filter((l) => l !== undefined)

  if (feedbackLearnings) {
    const { insights, avoid, examples_of_what_works } = feedbackLearnings
    const learningLines: string[] = ['', 'What works for this founder (learned from their rated posts):']
    if (insights.length) learningLines.push(...insights.map((s) => `- ${s}`))
    if (avoid.length) {
      learningLines.push('Avoid:')
      learningLines.push(...avoid.map((s) => `- ${s}`))
    }
    if (examples_of_what_works.length) {
      learningLines.push('Patterns that land:')
      learningLines.push(...examples_of_what_works.map((s) => `- ${s}`))
    }
    lines.push(...learningLines)
  }

  if (examplePosts && examplePosts.length > 0) {
    lines.push('', 'Posts that resonated with this founder\'s audience — study the rhythm, structure, and opening:')
    examplePosts.forEach((p) => {
      lines.push(p)
      lines.push('---')
    })
  }

  return lines.join('\n')
}

// FIX 6: Follow-up question prompt now bans therapy-style questions and demands specificity
/** One sharp draw-out question to surface the hook before writing. */
export async function generateFollowupQuestion(input: {
  idea: string
  angle: string
  profile: GeneratedVoiceProfile | null
}): Promise<string> {
  const { text } = await generateText({
    model: groq(MODEL),
    system:
      'You are a sharp LinkedIn ghostwriter. The most specific moment is almost always the best hook. Ask ONE short question (under 20 words) that pulls out the most vivid, specific detail of the founder\'s idea. Never ask "why does this matter to you", "what\'s your goal", or any question that invites a vague or emotional answer — those are therapy questions, not hook-finding questions. Ask for a specific moment, number, decision, or turning point. Output only the question, no preamble.',
    prompt: `Angle: ${input.angle}\nTheir idea: "${input.idea}"\n\nAsk the one question that finds the sharpest, most concrete hook.`,
  })
  return text.trim().replace(/^["']|["']$/g, '')
}

// FIX 7: generatePostVariations now enforces distinct hooks across all three drafts
/** Generate 3 distinctly different posts on the same idea, in the founder's voice. */
export async function generatePostVariations(input: {
  idea: string
  angle: string
  followupQuestion?: string
  followupAnswer?: string
  /** Founder's notes on what to change about the earlier drafts. */
  feedback?: string
  /** The earlier drafts, so the model improves instead of repeating them. */
  previous?: string[]
  profile: GeneratedVoiceProfile | null
  feedbackLearnings?: FeedbackLearnings | null
  examplePosts?: string[]
}): Promise<string[]> {
  const detail =
    input.followupAnswer && input.followupAnswer.trim()
      ? `\nKey detail to build the hook around${input.followupQuestion ? ` (answer to "${input.followupQuestion}")` : ''}: ${input.followupAnswer}`
      : ''

  const revision =
    input.feedback && input.feedback.trim()
      ? `\n\nThe founder reviewed the earlier drafts and wants these changes: ${input.feedback.trim()}${
          input.previous && input.previous.length
            ? `\n\nEarlier drafts (improve on these, do not repeat them):\n${input.previous.map((p, i) => `Draft ${i + 1}:\n${p}`).join('\n\n')}`
            : ''
        }\nApply the requested changes to all 3 new drafts.`
      : ''

  const prompt = `Write 3 distinctly different LinkedIn posts about this idea. Each must use a completely different hook — different first word, different structure, different angle on the same idea — so the founder can choose the one that sounds most like them.

Angle: ${angleInstruction(input.angle)}
Their idea: ${input.idea}${detail}${revision}

Requirements for the 3 drafts:
- Draft 1: open with the outcome or the end state — drop the reader into the result first
- Draft 2: open with the specific moment or decision — the before/after, the turn
- Draft 3: open with the tension or the counterintuitive truth — the thing that makes people stop scrolling

None of the three posts should open with the same first word or use the same sentence structure in the hook.

Separate the 3 posts with a line containing only: <<<POST>>>
Output only the 3 posts and the separators. No numbering, no labels, no commentary.`

  const { text } = await generateText({
    model: groq(MODEL),
    system: buildVoiceSystemPrompt(input.profile, input.feedbackLearnings, input.examplePosts),
    prompt,
  })

  const parts = text
    .split(/<<<\s*POST\s*>>>/i)
    .map((p) => normalizePostFormatting(p))
    .filter(Boolean)

  // Fall back to the whole output if the model ignored the delimiter.
  const variations = parts.length >= 2 ? parts : [normalizePostFormatting(text)]
  return variations.slice(0, 3)
}

/**
 * Async capture: turn ONE raw thought into several DISTINCT posts, each using a
 * different angle, in the founder's voice. One model call returns them all.
 * Returns `{ angle, content }[]` mapped by the order of `angles`.
 */
const DISTINCT_ANGLES = ['story', 'lesson', 'hot_take'] as const

export async function generateDistinctPosts(input: {
  idea: string
  profile: GeneratedVoiceProfile | null
  /** Override the default spread of angles; defaults to 4 distinct ones. */
  angles?: string[]
  feedbackLearnings?: FeedbackLearnings | null
  examplePosts?: string[]
}): Promise<{ angle: string; content: string }[]> {
  const angles = input.angles?.length ? input.angles : [...DISTINCT_ANGLES]
  const numbered = angles.map((a, i) => `${i + 1}. ${angleInstruction(a)}`).join('\n')

  const prompt = `Write ${angles.length} distinctly different LinkedIn posts from this one raw thought. Each must stand on its own, with a completely different hook — different first word, different structure, different angle on the same idea — so the founder has genuinely different ways to show up.

Their raw thought: ${input.idea}

Write them in this exact order, one post per angle:
${numbered}

No two posts should open with the same first word or the same sentence structure.

Separate each post with a line containing only: <<<POST>>>
Output only the ${angles.length} posts and the separators. No numbering, no labels, no commentary.`

  const { text } = await generateText({
    model: groq(MODEL),
    system: buildVoiceSystemPrompt(input.profile, input.feedbackLearnings, input.examplePosts),
    prompt,
  })

  const parts = text
    .split(/<<<\s*POST\s*>>>/i)
    .map((p) => normalizePostFormatting(p))
    .filter(Boolean)

  // Map each returned post to its angle by position. If the model ignored the
  // delimiter we keep the single block under the first angle rather than lose it.
  const posts = (parts.length >= 2 ? parts : [normalizePostFormatting(text)]).slice(0, angles.length)
  return posts.map((content, i) => ({ angle: angles[i] ?? angles[0] ?? 'raw', content }))
}

/** Pull proper names of specific people / companies mentioned in a post. */
export async function detectMentions(content: string): Promise<string[]> {
  if (!content.trim()) return []
  const { text } = await generateText({
    model: groq(MODEL),
    system:
      'Extract the proper names of specific people or companies/organizations explicitly named in the post. Return ONLY a comma-separated list of those names. No titles, no roles, no generic words, no commentary. If none, return exactly: none',
    prompt: content,
  })
  const t = text.trim()
  if (/^none/i.test(t)) return []
  return Array.from(new Set(t.split(',').map((s) => s.trim()).filter(Boolean))).slice(0, 8)
}

/** Edit an existing post per a short instruction, keeping voice + specifics. */
export async function refinePostText(input: {
  content: string
  instruction: string
  profile: GeneratedVoiceProfile | null
  postFooter?: string | null
}): Promise<string> {
  const footerNote = input.postFooter?.trim()
    ? `\n\nIMPORTANT: The post ends with this signature — do not modify, move, or remove it:\n${input.postFooter.trim()}`
    : ''
  const { text } = await generateText({
    model: groq(MODEL),
    system: `${buildVoiceSystemPrompt(input.profile)}

You are editing an existing post, not rewriting it from scratch. Preserve the core idea, the specific details, the short sentence rhythm, and the intentional white space. The last line must land harder than everything above it — do not soften it. Output only the edited post text.${footerNote}`,
    prompt: `Edit this post: ${input.instruction}

Post:
${input.content}`,
  })
  return normalizePostFormatting(text)
}

export async function enrichVoiceProfileFromFeedback(input: {
  goodPosts: string[]
  badPosts: string[]
  dislikes: string[]
  currentLearnings: string | null
  /** Posts the founder rated 7–10: loved */
  highRatedPosts?: string[]
  /** Posts the founder approved but rated 1–4: weak fit */
  lowRatedApprovedPosts?: string[]
  /** Rejected drafts with their numeric rating */
  ratedDislikes?: Array<{ text: string; rating: number }>
}): Promise<FeedbackLearnings> {
  const goodSection = input.goodPosts.length
    ? `Posts the founder approved (rated good):\n${input.goodPosts.map((p, i) => `[${i + 1}] ${p}`).join('\n\n')}`
    : 'No approved posts yet.'
  const badSection = input.badPosts.length
    ? `Posts the founder rejected (rated bad):\n${input.badPosts.map((p, i) => `[${i + 1}] ${p}`).join('\n\n')}`
    : ''
  const dislikeSection = input.dislikes.length
    ? `Drafts the founder disliked (from generation):\n${input.dislikes.map((p, i) => `[${i + 1}] ${p}`).join('\n\n')}`
    : ''
  const highRatedSection = input.highRatedPosts?.length
    ? `Posts the founder loved (rated 7–10/10):\n${input.highRatedPosts.map((p, i) => `[${i + 1}] ${p}`).join('\n\n')}`
    : ''
  const lowRatedSection = input.lowRatedApprovedPosts?.length
    ? `Posts the founder approved but felt lukewarm about (rated 1–4/10):\n${input.lowRatedApprovedPosts.map((p, i) => `[${i + 1}] ${p}`).join('\n\n')}`
    : ''
  const ratedDislikesSection = input.ratedDislikes?.length
    ? `Rejected drafts with founder's rating (1=way off, 10=almost there):\n${input.ratedDislikes.map((d, i) => `[${i + 1}] Rating ${d.rating}/10: ${d.text}`).join('\n\n')}`
    : ''
  const priorSection = input.currentLearnings
    ? `Prior learnings (refine, don't overwrite wholesale):\n${input.currentLearnings}`
    : ''

  const { text } = await generateText({
    model: groq(MODEL),
    system: `You are analyzing a founder's content feedback to extract what works and what to avoid. Be specific and concrete. Output valid JSON only — no markdown, no code fences, no commentary.`,
    prompt: `Analyze this founder's content signals and output a JSON object with exactly these three keys:
- "insights": array of up to 5 specific strings about what structural/tonal patterns make their high-rated/approved posts work
- "avoid": array of up to 5 specific strings about what makes their low-rated/disliked posts miss (be specific about patterns)
- "examples_of_what_works": array of up to 5 specific strings about patterns worth repeating

${highRatedSection}

${goodSection}

${lowRatedSection}

${badSection}

${ratedDislikesSection}

${dislikeSection}

${priorSection}

Return only the JSON object. Example format: {"insights":["..."],"avoid":["..."],"examples_of_what_works":["..."]}`,
  })

  try {
    const cleaned = text.trim().replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '')
    const parsed = JSON.parse(cleaned) as Partial<FeedbackLearnings>
    return {
      insights: Array.isArray(parsed.insights) ? parsed.insights.slice(0, 5) : [],
      avoid: Array.isArray(parsed.avoid) ? parsed.avoid.slice(0, 5) : [],
      examples_of_what_works: Array.isArray(parsed.examples_of_what_works) ? parsed.examples_of_what_works.slice(0, 5) : [],
    }
  } catch {
    return { insights: [], avoid: [], examples_of_what_works: [] }
  }
}

// ─── V1 Agent Pipeline ────────────────────────────────────────────────────────

function safeParseJSON<T>(text: string, fallback: T): T {
  try {
    const cleaned = text.trim().replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '')
    return JSON.parse(cleaned) as T
  } catch {
    return fallback
  }
}

/** Layer 1: Extract narrative structure from a raw founder thought. */
export async function extractStory(rawThought: string): Promise<StoryExtraction> {
  const fallback: StoryExtraction = { moment: null, problem: null, emotion: null, realization: null, lesson: null }
  try {
    const { text } = await generateText({
      model: groq(MODEL),
      system: 'You are extracting the narrative structure from a raw founder thought. Return valid JSON only — no markdown, no commentary.',
      prompt: `Extract the narrative structure from this founder thought. Return a JSON object with exactly these keys: "moment" (the specific situation or event), "problem" (what was hard or broken), "emotion" (how they felt), "realization" (the insight or turn), "lesson" (what they learned). Use null for any key you cannot extract.\n\nThought: ${rawThought}`,
    })
    const parsed = safeParseJSON<Partial<StoryExtraction>>(text, {})
    return {
      moment: parsed.moment ?? null,
      problem: parsed.problem ?? null,
      emotion: parsed.emotion ?? null,
      realization: parsed.realization ?? null,
      lesson: parsed.lesson ?? null,
    }
  } catch {
    return fallback
  }
}

/** Layer 1: Extract beliefs and anti-beliefs surfaced in a raw thought. */
export async function extractBeliefs(
  rawThought: string,
  existingBeliefs: string[] = []
): Promise<BeliefExtraction> {
  const fallback: BeliefExtraction = { beliefs: [], anti_beliefs: [] }
  try {
    const { text } = await generateText({
      model: groq(MODEL),
      system: 'You are extracting a founder\'s belief system from their writing. Return valid JSON only.',
      prompt: `Extract any explicit or implied beliefs or anti-beliefs from this thought. A belief is something the founder clearly stands behind (e.g. "shipped beats perfect"). An anti-belief is something they push back against.\n\nExisting beliefs to avoid duplicating: ${existingBeliefs.join(', ') || 'none'}\n\nThought: ${rawThought}\n\nReturn JSON: {"beliefs": [...], "anti_beliefs": [...]}. Return empty arrays if nothing clear.`,
    })
    const parsed = safeParseJSON<Partial<BeliefExtraction>>(text, {})
    return {
      beliefs: Array.isArray(parsed.beliefs) ? parsed.beliefs.slice(0, 5) : [],
      anti_beliefs: Array.isArray(parsed.anti_beliefs) ? parsed.anti_beliefs.slice(0, 5) : [],
    }
  } catch {
    return fallback
  }
}

/** Layer 1: Extract primary and secondary emotion from a raw thought. */
export async function extractEmotion(rawThought: string): Promise<EmotionExtraction> {
  const fallback: EmotionExtraction = { primary_emotion: 'neutral', secondary_emotion: null, intensity: 5 }
  try {
    const { text } = await generateText({
      model: groq(MODEL),
      system: 'You are identifying the emotional core of a founder\'s thought. Return valid JSON only.',
      prompt: `Identify the primary and secondary emotions in this thought. Intensity is 1 (barely there) to 10 (overwhelming).\n\nThought: ${rawThought}\n\nReturn JSON: {"primary_emotion": "...", "secondary_emotion": "..." or null, "intensity": 1-10}`,
    })
    const parsed = safeParseJSON<Partial<EmotionExtraction>>(text, {})
    return {
      primary_emotion: typeof parsed.primary_emotion === 'string' ? parsed.primary_emotion : 'neutral',
      secondary_emotion: typeof parsed.secondary_emotion === 'string' ? parsed.secondary_emotion : null,
      intensity: typeof parsed.intensity === 'number' ? Math.min(10, Math.max(1, parsed.intensity)) : 5,
    }
  } catch {
    return fallback
  }
}

/** Layer 1: Extract internal and external tension from a raw thought. */
export async function extractTension(rawThought: string): Promise<TensionExtraction> {
  const fallback: TensionExtraction = { external_conflict: null, internal_conflict: null }
  try {
    const { text } = await generateText({
      model: groq(MODEL),
      system: 'You are identifying tension and conflict in a founder\'s thought. Return valid JSON only.',
      prompt: `Identify the external conflict (with the world, market, people) and internal conflict (doubt, fear, competing values) in this thought. Use null if not present.\n\nThought: ${rawThought}\n\nReturn JSON: {"external_conflict": "..." or null, "internal_conflict": "..." or null}`,
    })
    const parsed = safeParseJSON<Partial<TensionExtraction>>(text, {})
    return {
      external_conflict: typeof parsed.external_conflict === 'string' ? parsed.external_conflict : null,
      internal_conflict: typeof parsed.internal_conflict === 'string' ? parsed.internal_conflict : null,
    }
  } catch {
    return fallback
  }
}

/** Layer 2: Update voice metrics based on the raw thought and extraction context. */
export async function runVoiceAgent(
  rawThought: string,
  context: PreGenerationContext,
  currentMetrics: Partial<VoiceMetrics> | null
): Promise<Partial<VoiceMetrics>> {
  try {
    const { text } = await generateText({
      model: groq(MODEL),
      system: 'You are analyzing a founder\'s writing to update their voice profile metrics. Return valid JSON only.',
      prompt: `Based on this thought and its extracted context, update the voice metrics. Only return metrics you are confident about.

Raw thought: ${rawThought}
Story: ${JSON.stringify(context.story)}
Emotions: ${JSON.stringify(context.emotions)}
Tension: ${JSON.stringify(context.themes)}
Current metrics: ${JSON.stringify(currentMetrics ?? {})}

Return JSON with any subset of these keys (omit keys you're unsure about):
- "vulnerability_score": 1-10 (how openly does this founder share doubt/fear/failure?)
- "contrarian_score": 1-10 (how often do they push against conventional wisdom?)
- "specificity_score": 1-10 (how specific and concrete vs vague and general?)
- "opening_style": one of "outcome-first" | "moment-first" | "question" | "tension-first" | "number-first"
- "lesson_style": one of "explicit" | "implicit" | "question"
- "storytelling_pref": one of "short-arc" | "long-arc" | "no-arc"`,
    })
    return safeParseJSON<Partial<VoiceMetrics>>(text, {})
  } catch {
    return {}
  }
}

/** Layer 2: Generate up to 2 emotional/tension clarification questions. */
export async function generateClarificationQuestions(
  rawThought: string,
  story: StoryExtraction,
  emotions: EmotionExtraction,
  tension: TensionExtraction
): Promise<string[]> {
  try {
    const { text } = await generateText({
      model: groq(MODEL),
      system: `You are a sharp LinkedIn ghostwriter. Your job is to surface the emotional core of a founder's idea before writing it.

Rules for your questions:
- Maximum 2 questions
- Ask about emotions, fear, doubt, internal conflict, or a specific vivid moment
- NEVER ask factual questions ("What industry are you in?", "How long did this take?")
- NEVER ask "why does this matter to you" — too vague
- Each question must be under 20 words
- If the raw thought already has enough emotional and specific detail, return an empty array
- Output JSON only: {"questions": ["...", "..."]} or {"questions": []}`,
      prompt: `Raw thought: ${rawThought}

Extracted context:
- Story: ${JSON.stringify(story)}
- Primary emotion: ${emotions.primary_emotion} (intensity ${emotions.intensity}/10)
- Tension: ${JSON.stringify(tension)}

What 1-2 questions would surface the sharpest emotional detail or tension for a LinkedIn post? Return empty if the thought is already specific enough.`,
    })
    const parsed = safeParseJSON<{ questions?: string[] }>(text, { questions: [] })
    return Array.isArray(parsed.questions) ? parsed.questions.slice(0, 2) : []
  } catch {
    return []
  }
}

/** Layer 2: Generate 3 post variations using the full memory context. */
export async function generatePostVariationsWithMemory(input: {
  rawThought: string
  angle: string
  /** When angle is "other", pass the founder's custom angle description here. */
  angleOverride?: string
  followupAnswers?: string[]
  feedback?: string
  previous?: string[]
  profile: GeneratedVoiceProfile | null
  feedbackLearnings?: FeedbackLearnings | null
  examplePosts?: string[]
  founderMemory?: FounderMemory | null
  preGenContext?: PreGenerationContext | null
}): Promise<string[]> {
  const detail = input.followupAnswers?.filter(Boolean).length
    ? `\nKey context from founder: ${input.followupAnswers.filter(Boolean).join(' | ')}`
    : ''

  const revision =
    input.feedback?.trim()
      ? `\n\nFounder wants these changes: ${input.feedback.trim()}${
          input.previous?.length
            ? `\n\nEarlier drafts (improve on these, do not repeat them):\n${input.previous.map((p, i) => `Draft ${i + 1}:\n${p}`).join('\n\n')}`
            : ''
        }\nApply the requested changes to all 3 new drafts.`
      : ''

  const prompt = `Write 3 distinctly different LinkedIn posts about this idea. Each must use a completely different hook — different first word, different structure, different angle.

Angle: ${input.angleOverride ?? angleInstruction(input.angle)}
Their idea: ${input.rawThought}${detail}${revision}

Requirements for the 3 drafts:

- Draft 1 (VOICE-LOCKED): Must sound unmistakably like this specific founder — 8-9/10 voice match. Open with the outcome or end state. Use their exact sentence rhythm, word choices, and tone. A reader who knows this founder should immediately recognize it as theirs.

- Draft 2 (VOICE-LOCKED): Must sound unmistakably like this specific founder — 8-9/10 voice match. Open with the specific moment or decision — the before/after, the turn. Same instruction: recognizably their voice, not generic LinkedIn.

- Draft 3 (EXPERIMENT): Take more creative liberty with structure and style while keeping the founder's core idea and beliefs. This draft can be 5-7/10 voice match — try a different rhythm, hook style, or structure they haven't used before. Open with the tension or counterintuitive truth.

None of the three posts should open with the same first word or use the same sentence structure in the hook.

Separate the 3 posts with a line containing only: <<<POST>>>
Output only the 3 posts and the separators. No numbering, no labels, no commentary.`

  const { text } = await generateText({
    model: groq(MODEL),
    system: buildVoiceSystemPromptV2(input.profile, input.feedbackLearnings, input.examplePosts, input.founderMemory, input.preGenContext),
    prompt,
  })

  const parts = text
    .split(/<<<\s*POST\s*>>>/i)
    .map((p) => normalizePostFormatting(p))
    .filter(Boolean)

  const variations = parts.length >= 2 ? parts : [normalizePostFormatting(text)]
  return variations.slice(0, 3)
}

/** Post-generation: measure what % of specific details from the raw thought survived into the draft. */
export async function measureSpecificity(rawThought: string, generatedPost: string): Promise<number> {
  try {
    const { text } = await generateText({
      model: groq(MODEL),
      system: 'You are measuring how much of the founder\'s specific detail survived from raw thought to final post. Return only an integer 0-100.',
      prompt: `Raw thought: ${rawThought}\n\nGenerated post:\n${generatedPost}\n\nOn a scale of 0-100, what percentage of the specific details (numbers, names, concrete moments, exact situations) from the raw thought appear in the generated post? Return only the integer.`,
    })
    const score = parseInt(text.trim(), 10)
    return isNaN(score) ? 70 : Math.min(100, Math.max(0, score))
  } catch {
    return 70
  }
}

/** Post-generation: remove AI fluff patterns from a draft, return clean version. */
export async function detectAIFluff(postContent: string): Promise<{ clean: string; removed: string[] }> {
  try {
    const { text } = await generateText({
      model: groq(MODEL),
      system: `You are cleaning AI-generated fluff from a LinkedIn post. Return valid JSON only.

Fluff patterns to remove or rewrite:
- Generic lessons that could apply to anyone ("The lesson here is...", "This taught me that...")
- Motivational filler ("Keep pushing", "Stay the course", "Trust the process")
- Corporate opener patterns ("I've been thinking about...", "Excited to share...", "Proud to announce...")
- Vague emotional statements ("It was a transformative experience", "This changed everything")
- Hollow call-to-actions ("What do you think?", "Share your thoughts below")

Rules:
- Preserve all specific facts, numbers, names, and story details
- Preserve the founder's voice and rhythm
- Only rewrite if there is a clear fluff pattern — do not over-clean
- Output JSON: {"clean": "...", "removed": ["..."]}`,
      prompt: `Clean this post:\n\n${postContent}`,
    })
    const parsed = safeParseJSON<{ clean?: string; removed?: string[] }>(text, {})
    return {
      clean: typeof parsed.clean === 'string' && parsed.clean.trim() ? normalizePostFormatting(parsed.clean) : postContent,
      removed: Array.isArray(parsed.removed) ? parsed.removed : [],
    }
  } catch {
    return { clean: postContent, removed: [] }
  }
}

/** Score how much a post sounds like the founder (1-10). */
export async function scoreFounderRecognition(
  postContent: string,
  profile: GeneratedVoiceProfile | null,
  founderMemory?: FounderMemory | null
): Promise<number> {
  if (!profile) return 7
  try {
    const memoryContext = founderMemory?.beliefs.length
      ? `\nFounder's beliefs: ${founderMemory.beliefs.slice(0, 3).join(', ')}`
      : ''
    const dictContext = founderMemory?.founder_dictionary
      ? `\nSignature phrases: ${Object.keys(founderMemory.founder_dictionary).slice(0, 5).join(', ')}`
      : ''

    const { text } = await generateText({
      model: groq(MODEL),
      system: 'You are rating how authentically a LinkedIn post matches a specific founder\'s voice. Return only an integer 1-10.',
      prompt: `Founder profile:
- Name: ${profile.founder.name}, Role: ${profile.founder.role}
- Voice: ${profile.voice.style_descriptors?.join(', ') ?? 'not specified'}
- In their words: "${profile.voice.voice_text ?? ''}"
- Post length preference: ${profile.voice.post_length}${memoryContext}${dictContext}

Post to rate:
${postContent}

Rate 1-10 how much this sounds like this specific founder (not just good LinkedIn writing — specifically THEM). Return only the integer.`,
    })
    const score = parseInt(text.trim(), 10)
    return isNaN(score) ? 7 : Math.min(10, Math.max(1, score))
  } catch {
    return 7
  }
}

/**
 * Extract recurring themes (topics the founder keeps writing about) and signature phrases
 * (short expressions unique to this founder) from a single raw thought.
 * Designed to be called on every thought so the data accumulates over time.
 */
export async function extractThemesAndPhrases(
  rawThought: string,
  existingThemes: string[]
): Promise<{ themes: string[]; phrases: Record<string, number> }> {
  const fallback = { themes: [], phrases: {} }
  try {
    const { text } = await generateText({
      model: groq(MODEL),
      system:
        "You are building a founder's content fingerprint from their writing. Return valid JSON only — no markdown, no commentary.",
      prompt: `Analyze this founder's thought and extract:

1. "themes": 1–3 short topic keywords that this thought falls under (e.g. "IELTS pricing", "student anxiety", "AI education", "market gaps"). These should be reusable labels that other thoughts might also share. Avoid overly specific phrases — pick the recurring category, not the one-off detail. Existing themes already captured (avoid exact duplicates but can add related ones): [${existingThemes.join(', ') || 'none yet'}]

2. "phrases": signature expressions from this specific founder's vocabulary — short (2–6 words) patterns that feel distinctly theirs, not generic LinkedIn speak. These are the phrases that, if you read them, you'd know it's this founder. Score each one 1 (appeared once) since we track cumulative counts across thoughts.

Thought: ${rawThought}

Return JSON: {"themes": ["...", "..."], "phrases": {"phrase": 1, ...}}
Return {} for phrases if none are distinct enough. Aim for quality over quantity.`,
    })
    const parsed = safeParseJSON<{ themes?: string[]; phrases?: Record<string, number> }>(text, {})
    return {
      themes: Array.isArray(parsed.themes) ? parsed.themes.slice(0, 4).map((t) => t.trim()).filter(Boolean) : [],
      phrases: parsed.phrases && typeof parsed.phrases === 'object' ? parsed.phrases : {},
    }
  } catch {
    return fallback
  }
}

/**
 * Scan a raw thought for milestone story vault entries (first_customer, first_hire, etc.).
 * Only extracts fields that are currently null — never overwrites existing entries.
 */
export async function extractStoryVaultUpdates(
  rawThought: string,
  existing: FounderMemory['story_vault']
): Promise<Partial<FounderMemory['story_vault']>> {
  const nullFields = (Object.keys(existing) as Array<keyof FounderMemory['story_vault']>).filter(
    (k) => existing[k] === null
  )
  if (nullFields.length === 0) return {}

  try {
    const { text } = await generateText({
      model: groq(MODEL),
      system:
        "You are extracting milestone moments from a founder's writing. Return valid JSON only — no markdown, no commentary.",
      prompt: `Scan this founder thought for any of these milestone moments and extract them as 1–2 sentence summaries.

Definitions:
- first_customer: getting their very first paying customer
- first_hire: making their first hire
- biggest_mistake: a major mistake or failure they describe
- pivot_moment: a significant pivot or change in direction

Only extract a field if it is clearly and specifically mentioned. If not present, omit the field entirely.

Fields to look for: ${nullFields.join(', ')}

Thought: ${rawThought}

Return JSON with only the fields that are clearly present (e.g. {"first_customer": "Got first paying customer via I-20 Fever consultancy."}). Return {} if nothing matches.`,
    })
    const parsed = safeParseJSON<Partial<FounderMemory['story_vault']>>(text, {})
    const result: Partial<FounderMemory['story_vault']> = {}
    for (const field of nullFields) {
      const val = parsed[field]
      if (val && typeof val === 'string' && val.trim()) {
        result[field] = val.trim()
      }
    }
    return result
  } catch {
    return {}
  }
}

/** Extract initial beliefs, themes, and dictionary from sample posts during onboarding. */
export async function extractMemoryFromSamplePosts(posts: string[]): Promise<{
  beliefs: string[]
  anti_beliefs: string[]
  themes: string[]
  dictionary: Record<string, number>
}> {
  const fallback = { beliefs: [], anti_beliefs: [], themes: [], dictionary: {} }
  if (!posts.filter(Boolean).length) return fallback

  try {
    const { text } = await generateText({
      model: groq(MODEL),
      system: 'You are analyzing a founder\'s writing samples to build their initial memory profile. Return valid JSON only.',
      prompt: `Analyze these writing samples from a founder:

${posts.filter(Boolean).map((p, i) => `Post ${i + 1}:\n${p}`).join('\n\n---\n\n')}

Extract:
1. "beliefs": up to 5 things they clearly stand behind (e.g. "shipped beats perfect", "customers over investors")
2. "anti_beliefs": up to 5 things they push back against (e.g. "hustle culture is overrated")
3. "themes": up to 6 recurring topics they write about (e.g. "bootstrapping", "hiring", "product decisions")
4. "dictionary": their signature phrases with how many times each appears. A signature phrase is a short expression (2-5 words) that feels unique to them — not generic LinkedIn phrases.

Return JSON: {"beliefs": [...], "anti_beliefs": [...], "themes": [...], "dictionary": {"phrase": count, ...}}`,
    })
    const parsed = safeParseJSON<{
      beliefs?: string[]
      anti_beliefs?: string[]
      themes?: string[]
      dictionary?: Record<string, number>
    }>(text, {})
    return {
      beliefs: Array.isArray(parsed.beliefs) ? parsed.beliefs.slice(0, 5) : [],
      anti_beliefs: Array.isArray(parsed.anti_beliefs) ? parsed.anti_beliefs.slice(0, 5) : [],
      themes: Array.isArray(parsed.themes) ? parsed.themes.slice(0, 6) : [],
      dictionary: parsed.dictionary && typeof parsed.dictionary === 'object' ? parsed.dictionary : {},
    }
  } catch {
    return fallback
  }
}

/** V2 system prompt: injects founder memory, beliefs, and pre-generation context. */
export function buildVoiceSystemPromptV2(
  profile: GeneratedVoiceProfile | null,
  feedbackLearnings?: FeedbackLearnings | null,
  examplePosts?: string[],
  founderMemory?: FounderMemory | null,
  preGenContext?: PreGenerationContext | null
): string {
  const base = buildVoiceSystemPrompt(profile, feedbackLearnings, examplePosts)

  const injections: string[] = []

  if (founderMemory) {
    if (founderMemory.beliefs.length) {
      injections.push(`\nThis founder believes: ${founderMemory.beliefs.join('. ')}.`)
    }
    if (founderMemory.anti_beliefs.length) {
      injections.push(`They push back against: ${founderMemory.anti_beliefs.join('. ')}.`)
    }
    const topPhrases = Object.entries(founderMemory.founder_dictionary)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([phrase]) => phrase)
    if (topPhrases.length) {
      injections.push(`Their signature phrases — use naturally, don't force them: ${topPhrases.join(', ')}.`)
    }
    if (founderMemory.recurring_themes.length) {
      injections.push(`Recurring themes in their content: ${founderMemory.recurring_themes.slice(0, 4).join(', ')}.`)
    }
  }

  if (preGenContext) {
    const { story, emotions, themes } = preGenContext
    const storyParts: string[] = []
    if (story.moment) storyParts.push(`moment: ${story.moment}`)
    if (story.emotion) storyParts.push(`emotion in the moment: ${story.emotion}`)
    if (story.problem) storyParts.push(`the problem: ${story.problem}`)
    if (story.realization) storyParts.push(`realization: ${story.realization}`)
    if (storyParts.length) {
      injections.push(`\nContext for this specific post — ${storyParts.join(', ')}.`)
    }
    if (emotions.primary_emotion && emotions.primary_emotion !== 'neutral') {
      const intensityNote = emotions.intensity >= 7 ? ' (strong — do not soften it)' : ''
      injections.push(`The primary emotion is ${emotions.primary_emotion}${intensityNote}.`)
    }
    if (themes.length) {
      injections.push(`Themes present: ${themes.join(', ')}.`)
    }
  }

  // Adaptive rules based on metrics
  const metrics = profile?.metrics
  if (metrics) {
    if (metrics.contrarian_score != null && metrics.contrarian_score >= 7) {
      injections.push('This founder is comfortable with contrarian takes — lean into the tension.')
    }
    if (metrics.vulnerability_score != null && metrics.vulnerability_score >= 7) {
      injections.push('This founder shares emotions openly — do not smooth over the feeling.')
    }
  }

  injections.push(
    '\nVoice fidelity priority: two of the three drafts must be immediately recognizable as this specific founder — not polished LinkedIn writing, not generic founder content, specifically THEM. The third draft may experiment with style.'
  )

  return base + '\n' + injections.join('\n')
}

export async function generateReactiveMessage(
  step: number,
  answers: VoiceAnswers
): Promise<string> {
  const step0 = answers.step0
  const step1 = answers.step1
  const step2 = answers.step2
  const step3 = answers.step3

  let context = ''
  if (step === 0) {
    const parts = [
      step0?.name && `Name: ${step0.name}`,
      step0?.role && `Role: ${step0.role}`,
      step0?.company && `Company: ${step0.company}`,
      step0?.description && `About: ${step0.description}`,
    ].filter(Boolean)
    context = parts.length > 0 ? parts.join('\n') : 'No info yet.'
  } else if (step === 1) {
    const parts = [
      step0?.name && `Founder: ${step0.name}`,
      step1?.audience?.length && `Audience: ${step1.audience.join(', ')}`,
      step1?.goal && `Goal: ${step1.goal}`,
    ].filter(Boolean)
    context = parts.join('\n') || 'Moving to audience and goal step.'
  } else if (step === 2) {
    const parts = [
      step0?.name && `Founder: ${step0.name}`,
      step0?.role && `Role: ${step0.role}`,
      step2?.voice_text && `Voice description: "${step2.voice_text}"`,
      step2?.style_descriptors?.length && `Style: ${step2.style_descriptors.join(', ')}`,
    ].filter(Boolean)
    context = parts.join('\n') || 'Describing their voice.'
  } else if (step === 3) {
    const neverSay = step3?.never_say ?? []
    const parts = [
      step0?.name && `Founder: ${step0.name}`,
      neverSay.length > 0 && `Patterns to avoid: ${neverSay.join(', ')}`,
      step3?.never_say_other && `Also avoid: ${step3.never_say_other}`,
    ].filter(Boolean)
    context = parts.join('\n') || 'Choosing red lines.'
  } else {
    context = `Founder: ${step0?.name ?? 'them'}. All steps complete. Post is being generated.`
  }

  const { text } = await generateText({
    model: groq(MODEL),
    system: REACTIVE_SYSTEM,
    prompt: `Step ${step} context:\n${context}\n\nRespond with one short line acknowledging this.`,
  })

  return text.trim()
}