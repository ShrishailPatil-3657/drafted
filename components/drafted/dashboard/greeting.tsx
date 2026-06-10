"use client"

import * as React from "react"
import { motion, useReducedMotion } from "framer-motion"
import type { GreetingState } from "@/lib/dashboard/mock-data"

function periodFor(hour: number) {
  if (hour < 12) return "morning"
  if (hour < 17) return "afternoon"
  return "evening"
}

function buildSubline({ pendingReview, publishesInHours }: GreetingState) {
  if (pendingReview <= 0 && publishesInHours == null) {
    return "You're all caught up. Nothing needs you today."
  }
  const parts: string[] = []
  if (pendingReview > 0) {
    parts.push(
      `${pendingReview} post${pendingReview === 1 ? "" : "s"} need your eyes`,
    )
  }
  if (publishesInHours != null) {
    const timeLabel =
      publishesInHours > 48
        ? `${Math.round(publishesInHours / 24)} days`
        : `${publishesInHours} hours`
    parts.push(`your next one goes live in ${timeLabel}`)
  }
  const sentence = parts.join(". ").replace(/^(\w)/, (c) => c.toUpperCase())
  return `${sentence}.`
}

export function Greeting({
  name,
  state,
}: {
  name: string
  state: GreetingState
}) {
  const reduce = useReducedMotion()
  const [now, setNow] = React.useState<Date | null>(null)

  // Render time client-side only to avoid hydration drift. Setting state on
  // mount is the intended pattern here; the rule's cascading-render concern
  // doesn't apply to a one-time client-only read.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  React.useEffect(() => setNow(new Date()), [])

  const period = now ? periodFor(now.getHours()) : "day"
  const stamp = now
    ? now.toLocaleDateString("en-US", { weekday: "long" }) +
      ", " +
      now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
    : ""

  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
    >
      <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground/70 tabular-nums min-h-[14px]">
        {stamp}
      </p>
      <h1 className="mt-1.5 font-display text-2xl font-semibold tracking-tight sm:text-[1.7rem]">
        Good {period}, {name}
      </h1>
      <p className="mt-2 text-sm text-muted-foreground sm:text-[0.95rem]">
        {buildSubline(state)}
      </p>
    </motion.div>
  )
}
