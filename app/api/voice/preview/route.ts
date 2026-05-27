import { streamVoicePreview } from '@/lib/ai/client'
import type { VoiceAnswers } from '@/types/voice'

export async function POST(request: Request) {
  const body = (await request.json()) as { answers: VoiceAnswers }
  const result = streamVoicePreview(body.answers)
  return result.toTextStreamResponse()
}
