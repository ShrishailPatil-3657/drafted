"use client"

import { motion, useReducedMotion } from "framer-motion"
import { AnimatedNumber } from "./animated-number"
import { ConnectLinkedInOverlay } from "./connect-linkedin"
import type { RecentPost } from "@/lib/dashboard/mock-data"

function Stat({ value, label, decimals = 0, suffix = "" }: { value: number; label: string; decimals?: number; suffix?: string }) {
  return (
    <div className="text-right">
      <div className="text-[0.92rem] font-semibold tabular-nums">
        <AnimatedNumber value={value} decimals={decimals} separator={decimals === 0} suffix={suffix} />
      </div>
      <div className="text-[0.62rem] uppercase tracking-wide text-muted-foreground/60">{label}</div>
    </div>
  )
}

export function RecentPerformance({
  posts,
  connected = true,
}: {
  posts: RecentPost[]
  connected?: boolean
}) {
  const reduce = useReducedMotion()

  return (
    <motion.section
      initial={reduce ? false : { opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className="mb-3.5">
        <h2 className="font-display text-base font-semibold tracking-tight">Recent performance</h2>
        <p className="mt-1 text-xs text-muted-foreground/70">Your last few posts, and what landed</p>
      </div>

      <div className="relative overflow-hidden rounded-2xl border border-border/70 bg-card/40">
        {!connected && (
          <ConnectLinkedInOverlay
            variant="compact"
          />
        )}
        {posts.map((p, i) => (
          <div
            key={p.id}
            className={[
              "grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-3 px-5 py-4 sm:grid-cols-[1fr_auto_auto_auto]",
              i < posts.length - 1 ? "border-b border-border/50" : "",
              p.best ? "bg-signal-muted" : "",
            ].join(" ")}
          >
            <div className="col-span-2 sm:col-span-1">
              <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                {p.title}
                {p.best && (
                  <span className="rounded-full border border-signal/30 px-2 py-0.5 text-[0.6rem] font-semibold uppercase tracking-wide text-signal">
                    Best this week
                  </span>
                )}
              </p>
              <p className="mt-1 text-[0.68rem] text-muted-foreground/60">
                Published {p.publishedDaysAgo} days ago
              </p>
            </div>
            <Stat value={p.impressions} label="impressions" />
            <Stat value={p.engagement} label="engagement" decimals={1} suffix="%" />
            <Stat value={p.inbound} label="inbound" />
          </div>
        ))}
      </div>
    </motion.section>
  )
}
