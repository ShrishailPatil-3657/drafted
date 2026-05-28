import { streamVoicePreview } from '@/lib/ai/client'
import type { VoiceAnswers } from '@/types/voice'

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { answers: VoiceAnswers }
    const result = streamVoicePreview(body.answers)
    return result.toTextStreamResponse()
  } catch (error) {
    console.error('[voice/preview]', error)
    return new Response('Generation failed', { status: 500 })
  }
}
