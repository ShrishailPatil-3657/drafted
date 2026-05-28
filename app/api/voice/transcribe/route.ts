import { transcribeAudio } from '@/lib/ai/client'

export async function POST(request: Request) {
  try {
    const formData = await request.formData()
    const audio = formData.get('audio')

    if (!audio || !(audio instanceof File)) {
      return Response.json({ error: 'No audio provided' }, { status: 400 })
    }

    const text = await transcribeAudio(audio)
    return Response.json({ text })
  } catch (error) {
    console.error('[voice/transcribe]', error)
    return Response.json({ error: 'Transcription failed' }, { status: 500 })
  }
}
