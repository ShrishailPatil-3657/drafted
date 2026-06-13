"use client"

import { Download, Plus, Share, X } from "lucide-react"
import { useInstallPrompt } from "./use-install-prompt"

/**
 * A quiet, dismissible nudge to put Drafted on the home screen. On Android /
 * desktop Chrome it fires the native install prompt; on iOS Safari it shows the
 * two-step Add to Home Screen path. Hidden once installed or recently dismissed.
 */
export function InstallPrompt() {
  const { state, promptInstall, dismiss } = useInstallPrompt()

  if (state !== "available" && state !== "ios-hint") return null

  return (
    <div className="px-4 pt-3 md:px-6">
      <div className="relative flex items-center gap-3 rounded-2xl border border-border/60 bg-zinc-900/40 p-4">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary">
          <Download className="size-5" />
        </span>

        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-zinc-100">
            Put Drafted on your home screen
          </p>
          {state === "available" ? (
            <p className="mt-0.5 text-xs text-muted-foreground">
              One tap to capture. No browser, no friction.
            </p>
          ) : (
            <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-muted-foreground">
              <span>Tap</span>
              <Share className="inline size-3.5" aria-label="the Share button" />
              <span>then</span>
              <span className="inline-flex items-center gap-1 rounded-md border border-border/60 px-1.5 py-0.5 text-[0.7rem] text-zinc-300">
                <Plus className="size-3" /> Add to Home Screen
              </span>
            </p>
          )}
        </div>

        {state === "available" && (
          <button
            type="button"
            onClick={() => void promptInstall()}
            className="shrink-0 rounded-xl bg-foreground px-3.5 py-2 text-xs font-semibold text-background transition-transform duration-200 ease-out active:scale-95"
          >
            Install
          </button>
        )}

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
