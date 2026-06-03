'use client'

import { useState, useRef, useCallback, useEffect } from 'react'

export type RecorderState = 'idle' | 'recording' | 'transcribing'

export function useAudioRecorder(onTranscript: (text: string) => void) {
  const [state, setState] = useState<RecorderState>('idle')
  const [elapsedSeconds, setElapsedSeconds] = useState(0)

  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  // Avoid stale closure over onTranscript — keep the ref current via an effect
  // (assigning during render isn't allowed).
  const onTranscriptRef = useRef(onTranscript)
  useEffect(() => {
    onTranscriptRef.current = onTranscript
  }, [onTranscript])

  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
  }, [])

  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })

      const mimeType = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : 'audio/mp4'

      const mediaRecorder = new MediaRecorder(stream, { mimeType })
      mediaRecorderRef.current = mediaRecorder
      chunksRef.current = []
      setElapsedSeconds(0)

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data)
      }

      mediaRecorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop())
        setState('transcribing')

        const blob = new Blob(chunksRef.current, { type: mimeType })
        const formData = new FormData()
        formData.append('audio', blob, `recording.${mimeType === 'audio/webm' ? 'webm' : 'mp4'}`)

        try {
          const res = await fetch('/api/voice/transcribe', {
            method: 'POST',
            body: formData,
          })
          if (res.ok) {
            const data = (await res.json()) as { text: string }
            onTranscriptRef.current(data.text)
          }
        } catch (err) {
          console.error('[transcribe] failed', err)
        } finally {
          setState('idle')
        }
      }

      mediaRecorder.start()
      setState('recording')

      timerRef.current = setInterval(() => {
        setElapsedSeconds((s) => s + 1)
      }, 1000)
    } catch (err) {
      console.error('[recorder] mic access denied', err)
    }
  }, [])

  const stopRecording = useCallback(() => {
    stopTimer()
    mediaRecorderRef.current?.stop()
  }, [stopTimer])

  const toggle = useCallback(() => {
    if (state === 'idle') startRecording()
    else if (state === 'recording') stopRecording()
  }, [state, startRecording, stopRecording])

  // Format seconds as m:ss
  const formattedTime = `${Math.floor(elapsedSeconds / 60)}:${String(elapsedSeconds % 60).padStart(2, '0')}`

  return { state, formattedTime, toggle }
}
