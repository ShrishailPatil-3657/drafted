"use client"

import Link from "next/link"

export function BetaBanner({
  daysRemaining,
  onFeedbackClick,
}: {
  daysRemaining: number
  onFeedbackClick: () => void
}) {
  const ended = daysRemaining <= 0
  const dayLabel = daysRemaining === 1 ? "1 day left" : `${daysRemaining} days left`

  return (
    <div className="flex items-center justify-between gap-3 border-b border-border bg-muted/40 px-4 py-2 text-xs text-muted-foreground">
      <span className="flex min-w-0 items-center gap-2">
        <span className="relative flex h-2 w-2 shrink-0">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary/60" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
        </span>
        <span className="truncate">
          {ended ? (
            <>Your Drafted OS beta has ended — your voice profile and posts are saved.</>
          ) : (
            <>
              You&apos;re in the Drafted OS beta{" "}
              <span className="text-foreground/40">·</span>{" "}
              <span className="font-medium text-foreground">{dayLabel}</span>
            </>
          )}
        </span>
      </span>

      {ended ? (
        <Link
          href="/pricing"
          className="shrink-0 rounded-full bg-primary px-3 py-1 font-medium text-primary-foreground transition-opacity hover:opacity-90"
        >
          Subscribe to continue
        </Link>
      ) : (
        <button
          type="button"
          onClick={onFeedbackClick}
          className="shrink-0 font-medium text-foreground transition-colors hover:text-primary"
        >
          Share feedback →
        </button>
      )}
    </div>
  )
}
