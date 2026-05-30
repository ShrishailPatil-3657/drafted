import { streamVoiceRefine } from '@/lib/ai/client'
import type { VoiceAnswers } from '@/types/voice'

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { currentPost: string; answers: VoiceAnswers }
    const result = streamVoiceRefine(body.currentPost, body.answers)
    return result.toTextStreamResponse()
  } catch (error) {
    console.error('[voice/refine]', error)
    return new Response('Refinement failed', { status: 500 })
  }
}
