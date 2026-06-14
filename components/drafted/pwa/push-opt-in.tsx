"use client"

import { useState } from "react"
import { Bell, Loader2, X } from "lucide-react"
import { usePushOptIn } from "./use-push-opt-in"

// In-memory dismissal — we only need "don't nag again this session".
let dismissedThisSession = false

/**
 * After a founder drops a thought, offer to ping them when the posts are ready —
 * the moment of highest intent. Only surfaces where push can actually work
 * (skips iOS Safari until the app is installed) and stays quiet once handled.
 *
 * `trigger` is a counter the parent bumps on each successful capture.
 */
export function PushOptIn({ trigger }: { trigger: number }) {
  const { support, permission, busy, subscribe } = usePushOptIn()
  const [open, setOpen] = useState(false)
  const [lastTrigger, setLastTrigger] = useState(0)

  // Respond to a new capture during render (React's recommended alternative to
  // an effect): open the prompt once per fresh trigger, when push is available.
  if (trigger !== lastTrigger) {
    setLastTrigger(trigger)
    const canPrompt =
      trigger > 0 &&
      support === "ready" &&
      permission() === "default" &&
      !dismissedThisSession
    if (canPrompt && !open) setOpen(true)
  }

  function dismiss() {
    dismissedThisSession = true
    setOpen(false)
  }

  async function onEnable() {
    const ok = await subscribe()
    setOpen(false)
    // Don't nag again this session if they declined the browser prompt.
    if (!ok) dismissedThisSession = true
  }

  if (!open) return null

  return (
    <div className="fixed inset-x-0 bottom-20 z-50 px-4 md:bottom-6 md:left-auto md:right-6 md:w-sm md:px-0">
      <div className="flex items-start gap-3 rounded-2xl border border-border/60 bg-zinc-900/95 p-4 shadow-lg backdrop-blur">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary">
          <Bell className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-zinc-100">
            Want a ping when they&rsquo;re ready?
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            We&rsquo;ll notify you the moment your posts land in Review.
          </p>
          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => void onEnable()}
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-lg bg-foreground px-3 py-1.5 text-xs font-semibold text-background transition-transform duration-200 ease-out active:scale-95 disabled:opacity-50"
            >
              {busy && <Loader2 className="size-3.5 animate-spin" />}
              Notify me
            </button>
            <button
              type="button"
              onClick={dismiss}
              className="rounded-lg px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              Not now
            </button>
          </div>
        </div>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss"
          className="shrink-0 rounded-lg p-1 text-muted-foreground/70 transition-colors hover:text-foreground"
        >
          <X className="size-4" />
        </button>
      </div>
    </div>
  )
}
