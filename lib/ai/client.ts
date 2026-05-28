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
