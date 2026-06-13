"use client"

import Link from "next/link"
import { useRef, useState } from "react"
import { motion, useReducedMotion } from "framer-motion"
import { ArrowUp, Check, Loader2, Mic, Square } from "lucide-react"
import { useVoiceCapture } from "@/components/drafted/create/use-voice-capture"
import { useOfflineCapture } from "@/components/drafted/pwa/use-offline-capture"
import { useAnalytics } from "@/hooks/use-analytics"
import type { MonthlyUsage } from "@/lib/usage"

/**
 * Slim full-width capture bar for the dashboard. Drop a raw thought — type it or
 * talk it — and we generate posts in the background. The founder never waits.
 */
export function CaptureBar({
  onCapture,
  usage,
}: {
  onCapture?: () => void
  usage?: MonthlyUsage
}) {
  const [text, setText] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState(false)
  const [queued, setQueued] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const lastSource = useRef<"voice" | "text">("text")
  const inputRef = useRef<HTMLTextAreaElement | null>(null)
  const { capture } = useAnalytics()
  const { submitCapture } = useOfflineCapture()

  const voice = useVoiceCapture((transcript) => {
    lastSource.current = "voice"
    setText((prev) => (prev ? `${prev} ${transcript}` : transcript))
    inputRef.current?.focus()
  })

  const reduce = useReducedMotion()
  const recording = voice.status === "recording"
  const transcribing = voice.status === "transcribing"

  const betaEnded = usage?.betaExpired ?? false
  const ideasLeft = usage && !usage.hasAccess ? Math.max(0, usage.ideasLimit - usage.ideasUsed) : null
  const isBlocked = betaEnded || (ideasLeft !== null && ideasLeft === 0)

  async function submit(source: "voice" | "text") {
    const raw = text.trim()
    if (!raw || submitting || isBlocked) return
    setSubmitting(true)
    setError(null)
    const res = await submitCapture(raw, source)
    setSubmitting(false)
    if (res.ok) {
      capture({ event: "thought_captured", source, word_count: raw.split(/\s+/).length })
      setText("")
      setQueued(res.queued)
      setDone(true)
      if (!res.queued) onCapture?.()
      window.setTimeout(() => setDone(false), 4000)
    } else {
      setError(res.error)
    }
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      void submit("text")
    }
  }

  if (isBlocked) {
    return (
      <motion.section
        initial={reduce ? false : { opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.4 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="rounded-2xl border border-border/60 bg-zinc-900/40 p-4 sm:p-5"
      >
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-zinc-200">
              {betaEnded ? "Your beta has ended" : "30 ideas used this month"}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {betaEnded ? (
                <>
                  Your voice profile &amp; posts are saved.{" "}
                  <Link href="/pricing" className="text-primary underline underline-offset-2">
                    Subscribe to keep posting
                  </Link>
                </>
              ) : (
                <>
                  Resets on the 1st.{" "}
                  <Link href="/pricing" className="text-primary underline underline-offset-2">
                    Upgrade for unlimited
                  </Link>
                </>
              )}
            </p>
          </div>
          <div className="shrink-0 rounded-full border border-border/60 px-3 py-1 text-xs font-medium text-muted-foreground">
            {betaEnded ? "Beta ended" : "0 left"}
          </div>
        </div>
      </motion.section>
    )
  }

  return (
    <motion.section
      initial={reduce ? false : { opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.4 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      className="rounded-2xl border border-primary/20 bg-primary/[0.04] p-4 sm:p-5"
    >
      {done ? (
        <div className="flex items-center gap-3 py-1.5">
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary/15 text-primary">
            <Check className="size-4" />
          </span>
          <div>
            <p className="text-sm font-semibold">
              {queued ? "Saved." : "Got it. I’m writing."}
            </p>
            <p className="text-xs text-muted-foreground">
              {queued
                ? "I’ll send it the moment you’re back online."
                : "Your posts will be in Review shortly. Drop another whenever."}
            </p>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3 @[640px]/main:flex-row @[640px]/main:items-center @[640px]/main:gap-5">
          <div className="@[640px]/main:shrink-0">
            <div className="flex items-center gap-2">
              <p className="text-[10px] font-medium uppercase tracking-[0.13em] text-primary/80">
                Got a minute?
              </p>
              {ideasLeft !== null && (
                <span className="rounded-full border border-border/60 px-2 py-0.5 text-[0.6rem] font-medium text-muted-foreground/70">
                  {ideasLeft} idea{ideasLeft === 1 ? "" : "s"} left
                </span>
              )}
            </div>
            <p className="mt-1 text-[1.05rem] font-semibold leading-tight tracking-tight">
              Talk to me. I&rsquo;ll do the writing.
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground @[640px]/main:max-w-[28ch]">
              Drop a raw thought. Posts ready when you&rsquo;re free.
            </p>
          </div>

          <div className="flex flex-1 items-end gap-2">
            <textarea
              ref={inputRef}
              value={text}
              onChange={(e) => {
                setText(e.target.value)
                lastSource.current = "text"
              }}
              onKeyDown={onKeyDown}
              rows={1}
              disabled={submitting || transcribing}
              placeholder={
                recording
                  ? "Listening… tap the square when you're done"
                  : transcribing
                    ? "Transcribing…"
                    : "A hiring lesson, a hot take, a win…"
              }
              className="min-h-10 flex-1 resize-none rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none placeholder:text-muted-foreground/60 focus-visible:ring-2 focus-visible:ring-ring/40 disabled:opacity-60"
            />

            <button
              type="button"
              onClick={() => (recording ? voice.stop() : void voice.start())}
              disabled={submitting || transcribing}
              aria-label={recording ? "Stop recording" : "Record a voice note"}
              className={`grid size-10 shrink-0 place-items-center rounded-xl border transition-colors disabled:opacity-50 ${
                recording
                  ? "border-transparent bg-primary text-primary-foreground"
                  : "border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              {transcribing ? (
                <Loader2 className="size-4 animate-spin" />
              ) : recording ? (
                <Square className="size-4 fill-current" />
              ) : (
                <Mic className="size-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => void submit(lastSource.current)}
              disabled={!text.trim() || submitting || transcribing}
              aria-label="Send thought"
              className="grid size-10 shrink-0 place-items-center rounded-xl bg-foreground text-background transition-transform duration-200 ease-out active:scale-95 disabled:opacity-40"
            >
              {submitting ? <Loader2 className="size-4 animate-spin" /> : <ArrowUp className="size-4" />}
            </button>
          </div>
        </div>
      )}

      {(error || voice.error) && (
        <p className="mt-2 text-xs text-destructive">{error ?? voice.error}</p>
      )}
    </motion.section>
  )
}
