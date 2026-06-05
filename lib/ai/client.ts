import { createGroq } from '@ai-sdk/groq'
import { generateText, streamText } from 'ai'
import type { VoiceAnswers, GeneratedVoiceProfile } from '@/types/voice'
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

  const system = `You are a ghostwriter for B2B founders on LinkedIn. Write exactly in the founder's voice — not polished, not generic, not template-like. Match their sentence structure, word choice, and rhythm exactly.

Rules:
- ${wordCountRule} — strictly respect this length
- No hashtags unless they use them in their own writing
- No "excited to share", "game-changer", "synergy", "leverage", "unlock", "journey", "empower" — ever
- No corporate speak
- Write one complete, publishable LinkedIn post
- Output the post text only — no title, no label, no explanation${rawPostsSample ? '\n- Mirror the writing style of their sample posts closely' : ''}`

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
- Remove any banned language or phrases
- Adjust length to ${wordCountRule}${rawPostsSample ? '\n- Adjust style to match the writing samples' : ''}
- No hashtags unless present in the original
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

const GLOBAL_BANNED =
  'game-changer, powerful, seamless, leverage, synergy, excited to share, thrilled to announce, revolutionary, best-in-class, cutting-edge, robust, holistic, empower, supercharge, unlock, journey, ecosystem, paradigm, disruptive'

/** System prompt that pins the model to the founder's saved voice profile. */
export function buildVoiceSystemPrompt(profile: GeneratedVoiceProfile | null): string {
  if (!profile) {
    return `You are a ghostwriter for a B2B founder on LinkedIn. Write in a direct, human, founder-to-founder voice. No corporate speak, no clichés. Never use: ${GLOBAL_BANNED}. Output the post text only, no labels or commentary.`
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
    '- No hashtags unless they use them in their own writing',
    `- Never use: ${[...(v.never_say ?? []), GLOBAL_BANNED].filter(Boolean).join(', ')}`,
    '- No em dashes; use periods or commas',
    '- Output the post text only — no title, no label, no explanation',
  ].filter(Boolean)
  return lines.join('\n')
}

/** One sharp draw-out question to surface the hook before writing. */
export async function generateFollowupQuestion(input: {
  idea: string
  angle: string
  profile: GeneratedVoiceProfile | null
}): Promise<string> {
  const { text } = await generateText({
    model: groq(MODEL),
    system:
      'You are a sharp LinkedIn ghostwriter. The most specific moment is almost always the best hook. Ask ONE short question (under 20 words) that pulls out the most vivid, specific detail of the founder\'s idea. Output only the question, no preamble.',
    prompt: `Angle: ${input.angle}\nTheir idea: "${input.idea}"\n\nAsk the one question that finds the hook.`,
  })
  return text.trim().replace(/^["']|["']$/g, '')
}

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

  const prompt = `Write 3 distinctly different LinkedIn posts about this idea. Each must use a different hook and a different structure, so the founder can choose the one that sounds most like them.

Angle: ${angleInstruction(input.angle)}
Their idea: ${input.idea}${detail}${revision}

Separate the 3 posts with a line containing only: <<<POST>>>
Output only the 3 posts and the separators. No numbering, no labels, no commentary.`

  const { text } = await generateText({
    model: groq(MODEL),
    system: buildVoiceSystemPrompt(input.profile),
    prompt,
  })

  const parts = text
    .split(/<<<\s*POST\s*>>>/i)
    .map((p) => p.trim())
    .filter(Boolean)

  // Fall back to the whole output if the model ignored the delimiter.
  const variations = parts.length >= 2 ? parts : [text.trim()]
  return variations.slice(0, 3)
}

/**
 * Async capture: turn ONE raw thought into several DISTINCT posts, each using a
 * different angle, in the founder's voice. One model call returns them all.
 * Returns `{ angle, content }[]` mapped by the order of `angles`.
 */
const DISTINCT_ANGLES = ['story', 'lesson', 'hot_take', 'playbook'] as const

export async function generateDistinctPosts(input: {
  idea: string
  profile: GeneratedVoiceProfile | null
  /** Override the default spread of angles; defaults to 4 distinct ones. */
  angles?: string[]
}): Promise<{ angle: string; content: string }[]> {
  const angles = input.angles?.length ? input.angles : [...DISTINCT_ANGLES]
  const numbered = angles.map((a, i) => `${i + 1}. ${angleInstruction(a)}`).join('\n')

  const prompt = `Write ${angles.length} distinctly different LinkedIn posts from this one raw thought. Each must stand on its own, with a different hook and a different structure, so the founder has several ways to show up.

Their raw thought: ${input.idea}

Write them in this exact order, one post per angle:
${numbered}

Separate each post with a line containing only: <<<POST>>>
Output only the ${angles.length} posts and the separators. No numbering, no labels, no commentary.`

  const { text } = await generateText({
    model: groq(MODEL),
    system: buildVoiceSystemPrompt(input.profile),
    prompt,
  })

  const parts = text
    .split(/<<<\s*POST\s*>>>/i)
    .map((p) => p.trim())
    .filter(Boolean)

  // Map each returned post to its angle by position. If the model ignored the
  // delimiter we keep the single block under the first angle rather than lose it.
  const posts = (parts.length >= 2 ? parts : [text.trim()]).slice(0, angles.length)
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
}): Promise<string> {
  const { text } = await generateText({
    model: groq(MODEL),
    system: `${buildVoiceSystemPrompt(input.profile)}

You are editing an existing post, not rewriting it from scratch. Preserve the core idea, the specific details, and the founder's voice. Output only the edited post text.`,
    prompt: `Edit this post: ${input.instruction}

Post:
${input.content}`,
  })
  return text.trim()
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
