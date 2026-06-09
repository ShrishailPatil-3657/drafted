"use client"

import { motion, useReducedMotion } from "framer-motion"
import { ArrowRight } from "lucide-react"
import type { VoiceAccuracy } from "@/lib/dashboard/mock-data"

function LinkedInGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className={className}>
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
    </svg>
  )
}

export function VoiceRing({
  voice,
  linkedinConnected,
}: {
  voice: VoiceAccuracy
  linkedinConnected: boolean
}) {
  const reduce = useReducedMotion()
  const ready = voice.sampleSize >= 5

  if (!linkedinConnected) {
    return (
      <motion.a
        href="/api/linkedin/connect"
        initial={reduce ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
        className="group flex items-center gap-3 rounded-2xl border border-border/70 bg-card/40 py-2.5 pl-2.5 pr-4 backdrop-blur-sm transition-colors hover:border-foreground/30"
      >
        <div className="grid size-11 place-items-center rounded-full border border-border/60 bg-card">
          <LinkedInGlyph className="size-5 text-foreground" />
        </div>
        <div className="leading-tight">
          <p className="text-sm font-semibold">Connect LinkedIn</p>
          <p className="mt-0.5 text-[0.7rem] text-muted-foreground/70">to schedule &amp; publish posts</p>
        </div>
        <ArrowRight className="size-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
      </motion.a>
    )
  }

  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
      className="flex items-center gap-3 rounded-2xl border border-border/70 bg-card/40 py-2.5 pl-2.5 pr-4 backdrop-blur-sm"
    >
      <div
        className="grid size-11 place-items-center rounded-full"
        style={{
          background: ready
            ? `conic-gradient(var(--signal) 0% ${voice.score}%, color-mix(in oklch, var(--foreground) 12%, transparent) ${voice.score}% 100%)`
            : `conic-gradient(color-mix(in oklch, var(--foreground) 14%, transparent) 0% 100%)`,
        }}
      >
        <div className="grid size-8.5 place-items-center rounded-full bg-background">
          <span className="text-[0.78rem] font-semibold tabular-nums">
            {ready ? `${voice.score}%` : "…"}
          </span>
        </div>
      </div>
      <div className="leading-tight">
        {ready ? (
          <>
            <p className="text-sm font-semibold">Sounds like you</p>
            <p className="mt-0.5 text-[0.7rem] text-muted-foreground/70">
              {voice.sampleSize} posts rated · {voice.edited} missed
            </p>
          </>
        ) : (
          <>
            <p className="text-sm font-semibold">Building your voice signal</p>
            <p className="mt-0.5 text-[0.7rem] text-muted-foreground/70">
              rate {Math.max(0, 5 - voice.sampleSize)} more {5 - voice.sampleSize === 1 ? "post" : "posts"} to unlock
            </p>
          </>
        )}
      </div>
    </motion.div>
  )
}
