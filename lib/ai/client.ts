import { createGroq } from '@ai-sdk/groq'
import { generateText, streamText } from 'ai'
import type { VoiceAnswers } from '@/types/voice'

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

export function buildVoicePreviewPrompt(answers: VoiceAnswers): {
  system: string
  prompt: string
} {
  const step0 = answers.step0
  const step1 = answers.step1
  const step2 = answers.step2
  const step3 = answers.step3
  const step4 = answers.step4
  const step5 = answers.step5
  const step6 = answers.step6
  const step7 = answers.step7
  const step8 = answers.step8

  const companyLine = step0
    ? `Company: ${step0.company}. ${step0.description}. Role: ${step0.role}.`
    : ''
  const audienceLine = step2 ? `Audience: ${step2.audience.join(', ')}.` : ''
  const topicsLine = step3
    ? `Topics: ${[...step3.topics, step3.topics_other].filter(Boolean).join(', ')}.`
    : ''
  const toneLine = step4 ? `Tone: ${step4.tone.join(', ')}.` : ''
  const personalityLine = step5
    ? `Voice (raw): "${step5.personality_text}"`
    : ''
  const neverSayLine = step6
    ? `Never use: ${[...step6.never_say, step6.never_say_other].filter(Boolean).join(', ')}.`
    : ''
  const goalLine = step7 ? `Post goal: ${step7.goal}.` : ''
  const stageLine = step1
    ? `Stage: ${step1.stage}. Industry: ${step1.industry.join(', ')}.`
    : ''

  const rawPostsSample =
    step8 && step8.raw_posts.filter(Boolean).length > 0
      ? `\n\nSample of their actual writing:\n${step8.raw_posts
          .filter(Boolean)
          .slice(0, 2)
          .map((p, i) => `Post ${i + 1}:\n${p}`)
          .join('\n\n')}`
      : ''

  const contextParts = [
    companyLine,
    stageLine,
    audienceLine,
    topicsLine,
    toneLine,
    personalityLine,
    neverSayLine,
    goalLine,
  ].filter(Boolean)

  const system = `You are a ghostwriter for B2B founders on LinkedIn. Write exactly in the founder's voice — not polished, not generic, not template-like. Match their sentence structure, word choice, and rhythm exactly.

Rules:
- 150–250 words max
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
