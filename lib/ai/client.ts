import { createGroq } from '@ai-sdk/groq'
import { generateText, streamText } from 'ai'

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
