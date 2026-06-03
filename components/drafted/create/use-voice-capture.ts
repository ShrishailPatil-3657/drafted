"use client"

import { useCallback, useRef, useState } from "react"

export type CaptureStatus = "idle" | "recording" | "transcribing"

/**
 * Records mic audio, then sends it to /api/voice/transcribe (Groq Whisper) and
 * hands back the text. Used by the composer so a founder can talk their idea.
 */
export function useVoiceCapture(onTranscript: (text: string) => void) {
  const [status, setStatus] = useState<CaptureStatus>("idle")
  const [error, setError] = useState<string | null>(null)
  const recorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const streamRef = useRef<MediaStream | null>(null)

  const start = useCallback(async () => {
    setError(null)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream

      const candidates = ["audio/webm", "audio/mp4", "audio/ogg"]
      const mime = candidates.find((m) => MediaRecorder.isTypeSupported(m)) ?? ""
      const recorder = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined)
      chunksRef.current = []

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data)
      }

      recorder.onstop = async () => {
        streamRef.current?.getTracks().forEach((t) => t.stop())
        const raw = recorder.mimeType || "audio/webm"
        const ext = raw.includes("mp4") ? "mp4" : raw.includes("ogg") ? "ogg" : "webm"
        const baseMime = ext === "mp4" ? "audio/mp4" : ext === "ogg" ? "audio/ogg" : "audio/webm"
        const blob = new Blob(chunksRef.current, { type: baseMime })
        if (blob.size === 0) {
          setStatus("idle")
          return
        }
        setStatus("transcribing")
        try {
          const file = new File([blob], `memo.${ext}`, { type: baseMime })
          const fd = new FormData()
          fd.append("audio", file)
          const res = await fetch("/api/voice/transcribe", { method: "POST", body: fd })
          const data = (await res.json()) as { text?: string; error?: string }
          if (res.ok && data.text) onTranscript(data.text.trim())
          else setError(data.error ?? "Could not transcribe that. Try again or type it.")
        } catch {
          setError("Could not transcribe that. Try again or type it.")
        } finally {
          setStatus("idle")
        }
      }

      recorder.start()
      recorderRef.current = recorder
      setStatus("recording")
    } catch {
      setError("Mic access blocked. Switch to Text and type instead.")
      setStatus("idle")
    }
  }, [onTranscript])

  const stop = useCallback(() => {
    const rec = recorderRef.current
    if (rec && rec.state !== "inactive") rec.stop()
  }, [])

  return { status, error, start, stop }
}
