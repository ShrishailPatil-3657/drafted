import { transcribeAudio } from '@/lib/ai/client'

export async function POST(request: Request) {
  try {
    const formData = await request.formData()
    const audio = formData.get('audio')

    if (!audio || !(audio instanceof File)) {
      return Response.json({ error: 'No audio provided' }, { status: 400 })
    }

    const MAX_SIZE = 25 * 1024 * 1024 // 25 MB — Groq's limit
    const ALLOWED_TYPES = ['audio/mpeg', 'audio/wav', 'audio/mp4', 'audio/webm', 'audio/ogg', 'audio/m4a', 'audio/x-m4a']

    if (audio.size > MAX_SIZE) {
      return Response.json({ error: 'Audio file too large (max 25 MB)' }, { status: 413 })
    }
    if (!ALLOWED_TYPES.includes(audio.type)) {
      return Response.json({ error: 'Unsupported audio format' }, { status: 415 })
    }

    const text = await transcribeAudio(audio)
    return Response.json({ text })
  } catch (error) {
    console.error('[voice/transcribe]', error)
    return Response.json({ error: 'Transcription failed' }, { status: 500 })
  }
}
