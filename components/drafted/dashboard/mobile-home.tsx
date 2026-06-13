"use client"

import { useRef, useState } from "react"
import Link from "next/link"
import { ArrowRight, ArrowUp, Check, Keyboard, Loader2, Mic, Square } from "lucide-react"
import { createCapture } from "@/actions/posts"
import { useVoiceCapture } from "@/components/drafted/create/use-voice-capture"
import { useAnalytics } from "@/hooks/use-analytics"
import type { MonthlyUsage } from "@/lib/usage"

type ReviewPeek = {
  count: number
  excerpt: string | null
}

/**
 * Capture-first mobile home. The mic is the hero — drop a thought on the go —
 * with a single "ready to review" peek so the payoff is visible. Analytics live
 * behind the Stats tab, not here. Shown only below md; desktop keeps the full
 * dashboard.
 */
export function MobileHome({
  name,
  review,
  usage,
}: {
  name: string
  review: ReviewPeek
  usage?: MonthlyUsage
}) {
  const [text, setText] = useState("")
  const [typing, setTyping] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const lastSource = useRef<"voice" | "text">("text")
  const { capture } = useAnalytics()

  const voice = useVoiceCapture((transcript) => {
    lastSource.current = "voice"
    setText((prev) => (prev ? `${prev} ${transcript}` : transcript))
    setTyping(true)
  })

  const recording = voice.status === "recording"
  const transcribing = voice.status === "transcribing"
  const betaEnded = usage?.betaExpired ?? false
  const ideasLeft = usage && !usage.hasAccess ? Math.max(0, usage.ideasLimit - usage.ideasUsed) : null
  const isBlocked = betaEnded || (ideasLeft !== null && ideasLeft === 0)

  async function submit() {
    const raw = text.trim()
    if (!raw || submitting || isBlocked) return
    setSubmitting(true)
    setError(null)
    const res = await createCapture({ rawText: raw, source: lastSource.current })
    setSubmitting(false)
    if (res.success) {
      capture({ event: "thought_captured", source: lastSource.current, word_count: raw.split(/\s+/).length })
      setText("")
      setTyping(false)
      setDone(true)
      window.setTimeout(() => setDone(false), 4000)
    } else {
      setError(res.error)
    }
  }

  return (
    <div className="flex min-h-[calc(100dvh-var(--header-height)-4rem)] flex-col px-5 pb-28 pt-4 md:hidden">
      <p className="text-[10px] font-medium uppercase tracking-[0.13em] text-muted-foreground/70">
        {greetingLine()}, {name}
      </p>
      <div className="mt-1 flex items-center gap-2">
        <h1 className="text-xl font-semibold tracking-tight">Talk to me.</h1>
        {ideasLeft !== null && (
          <span className="rounded-full border border-border/60 px-2 py-0.5 text-[0.6rem] font-medium text-muted-foreground/70">
            {ideasLeft}/{usage?.ideasLimit} left
          </span>
        )}
      </div>
      <p className="mt-1 text-sm text-muted-foreground">
        {betaEnded
          ? "Your beta has ended. Your work is saved — subscribe to keep posting."
          : isBlocked
            ? "You've used all 30 ideas this month. Resets on the 1st."
            : "Drop a raw thought. I'll draft posts in your voice."}
      </p>

      {/* Mic hero */}
      <div className="flex flex-1 flex-col items-center justify-center gap-6 py-6">
        {isBlocked ? (
          <div className="flex flex-col items-center gap-4 text-center">
            <div className="grid size-20 place-items-center rounded-full bg-zinc-800">
              <Mic className="size-9 text-zinc-600" />
            </div>
            <div>
              <p className="text-base font-semibold">{betaEnded ? "Beta ended" : "30 ideas used"}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {betaEnded ? "Your work is saved" : "Resets on the 1st"}
              </p>
            </div>
            <Link
              href="/pricing"
              className="rounded-full bg-zinc-50 px-5 py-2 text-sm font-semibold text-zinc-950 active:scale-95"
            >
              {betaEnded ? "Subscribe to continue" : "Upgrade for unlimited"}
            </Link>
          </div>
        ) : done ? (
          <div className="flex flex-col items-center gap-3 text-center">
            <span className="grid size-16 place-items-center rounded-full bg-primary/15 text-primary">
              <Check className="size-7" />
            </span>
            <div>
              <p className="text-base font-semibold">Got it. I&rsquo;m writing.</p>
              <p className="text-sm text-muted-foreground">Posts will be in Review shortly.</p>
            </div>
          </div>
        ) : (
          <>
            <button
              type="button"
              onClick={() => (recording ? voice.stop() : void voice.start())}
              disabled={submitting || transcribing}
              aria-label={recording ? "Stop recording" : "Hold to talk"}
              className={`relative grid size-32 place-items-center rounded-full text-signal-foreground shadow-lg transition-transform duration-200 ease-out active:scale-95 disabled:opacity-60 ${
                recording
                  ? "bg-signal ring-8 ring-signal/25"
                  : "bg-signal ring-[6px] ring-signal/15"
              }`}
            >
              {!recording && !transcribing && (
                <span className="absolute inset-0 animate-ping rounded-full border-2 border-signal/50 opacity-60" />
              )}
              {transcribing ? (
                <Loader2 className="size-10 animate-spin" />
              ) : recording ? (
                <Square className="size-9 fill-current" />
              ) : (
                <Mic className="size-11" />
              )}
            </button>
            <div className="text-center">
              <p className="text-base font-semibold">
                {recording ? "Listening… tap to finish" : transcribing ? "Transcribing…" : "Tap to talk"}
              </p>
              <button
                type="button"
                onClick={() => setTyping((v) => !v)}
                className="mt-1 inline-flex items-center gap-1.5 text-sm text-primary"
              >
                <Keyboard className="size-3.5" />
                or type a thought
              </button>
            </div>
          </>
        )}

        {typing && !done && (
          <div className="flex w-full items-end gap-2">
            <textarea
              value={text}
              onChange={(e) => {
                setText(e.target.value)
                lastSource.current = "text"
              }}
              rows={2}
              autoFocus
              disabled={submitting || transcribing}
              placeholder="What's on your mind?"
              className="min-h-12 flex-1 resize-none rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none placeholder:text-muted-foreground/60 focus-visible:ring-2 focus-visible:ring-ring/40 disabled:opacity-60"
            />
            <button
              type="button"
              onClick={() => void submit()}
              disabled={!text.trim() || submitting}
              aria-label="Send thought"
              className="grid size-12 shrink-0 place-items-center rounded-xl bg-foreground text-background transition-transform active:scale-95 disabled:opacity-40"
            >
              {submitting ? <Loader2 className="size-5 animate-spin" /> : <ArrowUp className="size-5" />}
            </button>
          </div>
        )}

        {/* Voice transcript ready but not in typing toggle — still allow send */}
        {!typing && text.trim() && !done && (
          <button
            type="button"
            onClick={() => void submit()}
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-full bg-foreground px-5 py-2.5 text-sm font-semibold text-background active:scale-95 disabled:opacity-50"
          >
            {submitting ? <Loader2 className="size-4 animate-spin" /> : "Send this thought"}
          </button>
        )}

        {(error || voice.error) && (
          <p className="text-center text-xs text-destructive">{error ?? voice.error}</p>
        )}
      </div>

      {/* Ready-to-review peek */}
      <Link
        href="/dashboard/review"
        className="rounded-2xl border border-border bg-card/40 p-4 transition-colors active:bg-card/70"
      >
        <div className="flex items-center justify-between">
          <p className="text-[10px] font-medium uppercase tracking-[0.13em] text-muted-foreground/70">
            {review.count > 0 ? `Ready to review · ${review.count}` : "Nothing waiting yet"}
          </p>
          <ArrowRight className="size-4 text-muted-foreground" />
        </div>
        <p className="mt-2 line-clamp-2 text-sm leading-snug">
          {review.count > 0 && review.excerpt
            ? review.excerpt
            : "Drop a thought above and your posts will land here."}
        </p>
      </Link>
    </div>
  )
}

function greetingLine() {
  const h = new Date().getHours()
  if (h < 12) return "Good morning"
  if (h < 18) return "Good afternoon"
  return "Good evening"
}
