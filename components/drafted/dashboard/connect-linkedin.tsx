"use client"

import { ArrowRight, Lock } from "lucide-react"
import { useAnalytics } from "@/hooks/use-analytics"

// Brand glyph (lucide dropped brand icons upstream). LinkedIn mark, inherits
// currentColor so it sits correctly on both the ink button and the badge.
function LinkedInGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className={className}>
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
    </svg>
  )
}

/**
 * Frosted overlay shown over any LinkedIn-derived surface while the account
 * is not connected. `backdrop-blur` frosts the sample content behind it, so
 * the card reads as "locked preview" rather than real data.
 *
 * - variant "full"    → the prominent connect moment (one per page). Headline,
 *                       sub, and the primary Connect button.
 * - variant "compact" → a quieter locked state for secondary surfaces. A
 *                       single ghost Connect affordance, no wall of buttons.
 *
 * The button is a link to `/api/linkedin/connect`, which starts the OAuth flow
 * for the signed-in user and redirects to LinkedIn's consent screen.
 */
const CONNECT_HREF = "/api/linkedin/connect"

export function ConnectLinkedInOverlay({
  variant = "full",
  headline = "Connect LinkedIn to see your growth",
  sub = "Impressions, followers, engagement and inbound, pulled straight from your posts.",
}: {
  variant?: "full" | "compact"
  headline?: string
  sub?: string
}) {
  const { capture } = useAnalytics()

  if (variant === "compact") {
    return (
      <div className="absolute inset-0 z-10 grid place-items-center rounded-2xl bg-background/50 backdrop-blur-md">
        <a
          href={CONNECT_HREF}
          onClick={() => capture({ event: "linkedin_connect_clicked", source: "compact_overlay" })}
          className="group inline-flex items-center gap-2 rounded-full border border-border bg-background/80 py-2 pl-3 pr-2 text-sm font-medium text-foreground shadow-sm transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]"
        >
          <Lock className="size-3.5 text-muted-foreground" />
          Connect LinkedIn
          <span className="grid size-5 place-items-center rounded-full bg-muted transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-0.5">
            <ArrowRight className="size-3" />
          </span>
        </a>
      </div>
    )
  }

  return (
    <div className="absolute inset-0 z-10 grid place-items-center rounded-2xl bg-background/40 px-6 text-center backdrop-blur-md">
      <div className="flex max-w-xs flex-col items-center">
        <div className="grid size-11 place-items-center rounded-xl border border-border/70 bg-card">
          <LinkedInGlyph className="size-5 text-foreground" />
        </div>
        <h3 className="mt-3 font-display text-base font-semibold tracking-tight">{headline}</h3>
        <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground/75">{sub}</p>
        <a
          href={CONNECT_HREF}
          onClick={() => capture({ event: "linkedin_connect_clicked", source: "full_overlay" })}
          className="group mt-4 inline-flex items-center gap-2 rounded-full bg-foreground py-2.5 pl-4 pr-2.5 text-sm font-semibold text-background transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]"
        >
          <LinkedInGlyph className="size-4" />
          Connect LinkedIn
          <span className="grid size-5 place-items-center rounded-full bg-background/15 transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-0.5">
            <ArrowRight className="size-3" />
          </span>
        </a>
      </div>
    </div>
  )
}
