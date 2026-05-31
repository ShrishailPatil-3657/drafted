import { generateReactiveMessage } from '@/lib/ai/client'
import type { VoiceAnswers } from '@/types/voice'

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { step: number; answers: VoiceAnswers }
    const message = await generateReactiveMessage(body.step, body.answers)
    return Response.json({ message })
  } catch (error) {
    console.error('[voice/message]', error)
    return new Response('Failed', { status: 500 })
  }
}
