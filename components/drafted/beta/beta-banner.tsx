"use client"

import { useState } from "react"
import Link from "next/link"

export function BetaBanner({
  daysRemaining,
  onFeedbackClick,
}: {
  daysRemaining: number
  onFeedbackClick: () => void
}) {
  const [dismissed, setDismissed] = useState(() => {
    if (typeof window === "undefined") return false
    return sessionStorage.getItem("beta_banner_dismissed") === "1"
  })

  if (dismissed) return null

  const ended = daysRemaining <= 0
  const label =
    daysRemaining === 1
      ? "1 day left in your beta."
      : `${daysRemaining} days left in your beta.`

  return (
    <div
      className="flex items-center justify-between px-4 py-2 text-xs"
      style={{
        background: "oklch(0.12 0.005 240)",
        borderBottom: "1px solid oklch(1 0 0 / 6%)",
        color: "oklch(0.55 0.008 240)",
        minHeight: "40px",
      }}
    >
      <span>
        {ended
          ? "Your beta has ended · Your voice profile & posts are saved."
          : `You're in the Drafted beta · ${label}`}
      </span>
      <div className="flex items-center gap-4">
        {ended ? (
          <Link
            href="/pricing"
            className="font-medium transition-colors hover:text-zinc-200"
            style={{ color: "oklch(0.82 0.006 240)" }}
          >
            Subscribe to continue →
          </Link>
        ) : (
          <button
            type="button"
            onClick={onFeedbackClick}
            className="transition-colors hover:text-zinc-300"
            style={{ color: "oklch(0.65 0.008 240)" }}
          >
            Share feedback →
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            sessionStorage.setItem("beta_banner_dismissed", "1")
            setDismissed(true)
          }}
          aria-label="Dismiss banner"
          className="transition-colors hover:text-zinc-400"
          style={{ color: "oklch(0.38 0.006 240)" }}
        >
          ✕
        </button>
      </div>
    </div>
  )
}
