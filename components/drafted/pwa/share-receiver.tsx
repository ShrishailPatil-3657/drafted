"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"
import { ArrowUp, Check, Loader2 } from "lucide-react"
import { createCapture } from "@/actions/posts"
import { useAnalytics } from "@/hooks/use-analytics"

/**
 * Receives content shared into Drafted from the OS share sheet. Shows it in a
 * capture box so the founder can trim a noisy share, then sends it through the
 * same `createCapture` path as the dashboard — usage limits and background
 * generation included.
 */
export function ShareReceiver({ initialText }: { initialText: string }) {
  const router = useRouter()
  const [text, setText] = useState(initialText)
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { capture } = useAnalytics()

  async function send() {
    const raw = text.trim()
    if (!raw || submitting) return
    setSubmitting(true)
    setError(null)
    const res = await createCapture({ rawText: raw, source: "text" })
    setSubmitting(false)
    if (res.success) {
      capture({
        event: "thought_captured",
        source: "share",
        word_count: raw.split(/\s+/).length,
      })
      setDone(true)
      window.setTimeout(() => router.replace("/dashboard"), 1200)
    } else {
      setError(res.error)
    }
  }

  return (
    <div className="mx-auto w-full max-w-xl px-5 py-8">
      {done ? (
        <div className="flex items-center gap-3 rounded-2xl border border-primary/20 bg-primary/[0.04] p-5">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary/15 text-primary">
            <Check className="size-4" />
          </span>
          <div>
            <p className="text-sm font-semibold">Got it. I&rsquo;m writing.</p>
            <p className="text-xs text-muted-foreground">
              Your posts will be in Review shortly.
            </p>
          </div>
        </div>
      ) : (
        <>
          <p className="text-[10px] font-medium uppercase tracking-[0.13em] text-primary/80">
            Shared to Drafted
          </p>
          <h1 className="mt-1 text-xl font-semibold tracking-tight">
            Drop this as a thought
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Trim it if you want. I&rsquo;ll turn it into posts in your voice.
          </p>

          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={6}
            autoFocus
            placeholder="What&rsquo;s the thought?"
            className="mt-4 w-full resize-none rounded-xl border border-border bg-background px-3.5 py-3 text-sm outline-none placeholder:text-muted-foreground/60 focus-visible:ring-2 focus-visible:ring-ring/40"
          />

          <button
            type="button"
            onClick={() => void send()}
            disabled={!text.trim() || submitting}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-foreground py-3 text-sm font-semibold text-background transition-transform duration-200 ease-out active:scale-[0.98] disabled:opacity-40"
          >
            {submitting ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <ArrowUp className="size-4" />
            )}
            Send this thought
          </button>

          {error && <p className="mt-2 text-xs text-destructive">{error}</p>}
        </>
      )}
    </div>
  )
}
