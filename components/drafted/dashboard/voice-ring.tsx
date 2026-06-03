"use client"

import { motion, useReducedMotion } from "framer-motion"
import type { VoiceAccuracy } from "@/lib/dashboard/mock-data"

/**
 * The one signal that is uniquely Drafted OS: does it still sound like you?
 * Emerald is the only color allowed here, and only because high accuracy
 * is positive movement.
 */
export function VoiceRing({ voice }: { voice: VoiceAccuracy }) {
  const reduce = useReducedMotion()
  const ready = voice.sampleSize >= 3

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
        <div className="grid size-[34px] place-items-center rounded-full bg-background">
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
              last {voice.sampleSize} posts · {voice.edited} needed edits
            </p>
          </>
        ) : (
          <>
            <p className="text-sm font-semibold">Building your voice</p>
            <p className="mt-0.5 text-[0.7rem] text-muted-foreground/70">
              a few more posts to lock it in
            </p>
          </>
        )}
      </div>
    </motion.div>
  )
}
