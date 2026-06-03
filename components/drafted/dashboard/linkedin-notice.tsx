"use client"

import * as React from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Check, X, TriangleAlert } from "lucide-react"

const MESSAGES: Record<string, { tone: "ok" | "warn"; text: string }> = {
  connected: { tone: "ok", text: "LinkedIn connected. Your posts can publish straight to your feed now." },
  denied: { tone: "warn", text: "LinkedIn connection canceled. No changes made." },
  error: { tone: "warn", text: "Something went wrong connecting LinkedIn. Give it another try." },
  misconfigured: { tone: "warn", text: "LinkedIn isn't configured yet. Add your API keys to .env.local." },
}

export function LinkedInNotice() {
  const params = useSearchParams()
  const router = useRouter()
  const status = params.get("linkedin")
  const [dismissed, setDismissed] = React.useState(false)

  const entry = status ? MESSAGES[status] : undefined
  if (!entry || dismissed) return null

  const ok = entry.tone === "ok"

  function dismiss() {
    setDismissed(true)
    // Drop the query param so a refresh doesn't resurface the notice.
    router.replace("/dashboard")
  }

  return (
    <div
      className={[
        "mb-6 flex items-center gap-3 rounded-xl border px-4 py-3 text-sm",
        ok
          ? "border-signal/30 bg-signal-muted text-foreground"
          : "border-border bg-card/50 text-foreground",
      ].join(" ")}
      role="status"
    >
      <span className={`grid size-5 shrink-0 place-items-center rounded-full ${ok ? "text-signal" : "text-muted-foreground"}`}>
        {ok ? <Check className="size-4" /> : <TriangleAlert className="size-4" />}
      </span>
      <p className="flex-1">{entry.text}</p>
      <button onClick={dismiss} className="text-muted-foreground transition-colors hover:text-foreground" aria-label="Dismiss">
        <X className="size-4" />
      </button>
    </div>
  )
}
