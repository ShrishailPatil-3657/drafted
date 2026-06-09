"use client"

import { useRef, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { ArrowRight, Check, Loader2, PenLine, X, Zap } from "lucide-react"
import { createCapture } from "@/actions/posts"

export function NewPostModal({ onClose }: { onClose: () => void }) {
  const router = useRouter()
  const [thought, setThought] = useState("")
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pending, start] = useTransition()
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  function handleGuided() {
    onClose()
    router.push("/dashboard/create")
  }

  function handleQuickCapture() {
    if (!thought.trim() || pending) return
    start(async () => {
      setError(null)
      const res = await createCapture({ rawText: thought.trim(), source: "text" })
      if (res.success) {
        setDone(true)
        window.setTimeout(() => onClose(), 1200)
      } else {
        setError(res.error)
      }
    })
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-background/60 backdrop-blur-sm px-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-sm rounded-2xl border border-border bg-background shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <span className="text-sm font-semibold">New post</span>
          <button
            type="button"
            onClick={onClose}
            className="grid size-7 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            aria-label="Close"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {done ? (
            <div className="flex flex-col items-center gap-3 py-4 text-center">
              <span className="grid size-10 place-items-center rounded-full bg-green-500/15">
                <Check className="size-5 text-green-500" />
              </span>
              <p className="text-sm font-semibold">On it.</p>
              <p className="text-xs text-muted-foreground">Posts will be ready in Needs Review shortly.</p>
            </div>
          ) : (
            <>
              {/* Quick capture */}
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Zap className="size-3.5 text-primary" />
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Quick capture</span>
                </div>
                <p className="text-xs text-muted-foreground">Drop a thought — AI drafts posts in the background. Ready in Needs Review.</p>
                <textarea
                  ref={textareaRef}
                  value={thought}
                  onChange={(e) => setThought(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) handleQuickCapture()
                  }}
                  rows={3}
                  disabled={pending}
                  placeholder="What's on your mind? A win, a lesson, a hot take…"
                  className="w-full resize-none rounded-xl border border-border bg-muted/30 px-3.5 py-3 text-sm leading-relaxed outline-none focus-visible:ring-2 focus-visible:ring-ring/40 disabled:opacity-60"
                  autoFocus
                />
                {error && <p className="text-xs text-destructive">{error}</p>}
                <button
                  type="button"
                  onClick={handleQuickCapture}
                  disabled={!thought.trim() || pending}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-foreground py-2.5 text-sm font-semibold text-background transition-transform active:scale-[0.98] disabled:opacity-50"
                >
                  {pending ? <Loader2 className="size-4 animate-spin" /> : <ArrowRight className="size-4" />}
                  {pending ? "Sending…" : "Draft it"}
                </button>
              </div>

              <div className="relative flex items-center gap-3">
                <div className="flex-1 border-t border-border/60" />
                <span className="text-[11px] text-muted-foreground/50">or</span>
                <div className="flex-1 border-t border-border/60" />
              </div>

              {/* Guided */}
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <PenLine className="size-3.5 text-muted-foreground" />
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Guided</span>
                </div>
                <p className="text-xs text-muted-foreground">Answer a few questions. Pick a variation. Polish it. Go live.</p>
                <button
                  type="button"
                  onClick={handleGuided}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-border py-2.5 text-sm font-medium text-foreground/80 transition-colors hover:text-foreground"
                >
                  <PenLine className="size-4" />
                  Write a post
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
