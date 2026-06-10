"use client"

import { motion } from "framer-motion"
import { ArrowUpRight, Calendar } from "lucide-react"

// ─── types ────────────────────────────────────────────────────────────────────

export type SuccessState =
  | { type: "published"; urn?: string | null }
  | { type: "scheduled"; scheduledFor: string }

function formatScheduledDate(iso: string) {
  const d = new Date(iso)
  return {
    date: d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }),
    time: d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true }),
  }
}

// ─── floating particles ───────────────────────────────────────────────────────

const PARTICLE_COLORS = ["#0A66C2", "#60a5fa", "#34d399", "#fbbf24", "#a78bfa"]

function FloatingParticles({ color }: { color: string }) {
  const particles = [
    { cx: -72, cy: -24, r: 5, delay: 0.7 },
    { cx: 72, cy: -30, r: 4, delay: 0.8 },
    { cx: -60, cy: 44, r: 3.5, delay: 0.9 },
    { cx: 62, cy: 38, r: 4.5, delay: 0.75 },
    { cx: 0, cy: -78, r: 4, delay: 0.85 },
    { cx: -28, cy: 72, r: 3, delay: 1.0 },
    { cx: 30, cy: -68, r: 3.5, delay: 0.65 },
  ]

  return (
    <div className="pointer-events-none absolute inset-0" style={{ transform: "none" }}>
      {particles.map((p, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full"
          style={{
            width: p.r * 2,
            height: p.r * 2,
            background: PARTICLE_COLORS[i % PARTICLE_COLORS.length],
            top: "50%",
            left: "50%",
            marginLeft: p.cx - p.r,
            marginTop: p.cy - p.r,
          }}
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: [0, 1.4, 1], opacity: [0, 1, 0.7] }}
          transition={{ delay: p.delay, duration: 0.5, ease: [0.34, 1.56, 0.64, 1] }}
        />
      ))}
    </div>
  )
}

// ─── ring + checkmark ─────────────────────────────────────────────────────────

function RingCheck({ type }: { type: "published" | "scheduled" }) {
  const isPublished = type === "published"
  const solidColor = isPublished ? "#0A66C2" : "#10b981"
  const glowColor = isPublished ? "rgba(10,102,194,0.20)" : "rgba(16,185,129,0.18)"

  return (
    <div className="relative flex items-center justify-center" style={{ width: 128, height: 128 }}>
      <FloatingParticles color={solidColor} />

      {/* Glow */}
      <motion.div
        className="absolute rounded-full"
        style={{
          inset: -16,
          background: `radial-gradient(circle, ${glowColor} 0%, transparent 70%)`,
          filter: "blur(20px)",
        }}
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: [0.6, 1.5, 1.2], opacity: [0, 0.8, 0.45] }}
        transition={{ delay: 0.5, duration: 0.8, ease: "easeOut" }}
      />

      {/* Solid filled circle */}
      <motion.div
        className="absolute rounded-full"
        style={{ inset: 12, background: solidColor }}
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.06, duration: 0.4, ease: [0.34, 1.56, 0.64, 1] }}
      />

      {/* SVG check */}
      <svg width="128" height="128" viewBox="0 0 128 128" fill="none" className="absolute inset-0">
        <circle cx="64" cy="64" r="60" stroke={solidColor} strokeWidth="1.5" strokeOpacity="0.2" />
        <motion.circle
          cx="64" cy="64" r="60"
          stroke={solidColor} strokeWidth="2" strokeLinecap="round" fill="none"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 0.5 }}
          transition={{ delay: 0.06, duration: 0.55, ease: [0.4, 0, 0.2, 1] }}
          style={{ rotate: -90, transformOrigin: "64px 64px" }}
        />
        <motion.path
          d="M40 64 L56 80 L88 46"
          stroke="#ffffff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ delay: 0.58, duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
        />
      </svg>
    </div>
  )
}

// ─── grid background ──────────────────────────────────────────────────────────

function GridBackground() {
  return (
    <div
      className="pointer-events-none absolute inset-0 opacity-[0.03]"
      aria-hidden
      style={{
        backgroundImage:
          "linear-gradient(var(--foreground) 1px, transparent 1px), linear-gradient(90deg, var(--foreground) 1px, transparent 1px)",
        backgroundSize: "40px 40px",
      }}
    />
  )
}

// ─── divider ─────────────────────────────────────────────────────────────────

function Divider() {
  return <div className="w-full border-t border-border/40" />
}

// ─── main component ───────────────────────────────────────────────────────────

export function PostSuccessScreen({
  state,
  postContent,
  onClose,
}: {
  state: SuccessState
  postContent: string
  onClose: () => void
}) {
  const isPublished = state.type === "published"
  const scheduled = state.type === "scheduled" ? formatScheduledDate(state.scheduledFor) : null

  const headline = isPublished ? "You're live." : "Scheduled."
  const subline = isPublished
    ? "Your post is on LinkedIn right now."
    : "One less thing to think about today."

  return (
    <motion.div
      className="relative flex h-full w-full flex-col overflow-hidden bg-background"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
    >
      <GridBackground />

      {/* Radial glow */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: isPublished
            ? "radial-gradient(ellipse 70% 50% at 50% 40%, rgba(10,102,194,0.07) 0%, transparent 65%)"
            : "radial-gradient(ellipse 70% 50% at 50% 40%, rgba(16,185,129,0.06) 0%, transparent 65%)",
        }}
        aria-hidden
      />

      {/* Content — full height, flex column */}
      <div className="relative z-10 flex h-full flex-col">

        {/* ── Top section: icon + headline ── */}
        <div className="flex flex-1 flex-col items-center justify-center px-8 pb-6 pt-12">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.04, duration: 0.4, ease: [0.34, 1.1, 0.64, 1] }}
          >
            <RingCheck type={state.type} />
          </motion.div>

          <motion.h2
            className="mt-8 text-4xl font-bold tracking-tight text-foreground"
            style={{ fontFamily: "'Satoshi', sans-serif" }}
            initial={{ y: 10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.44, duration: 0.36, ease: [0.4, 0, 0.2, 1] }}
          >
            {headline}
          </motion.h2>

          <motion.p
            className="mt-2 text-base text-muted-foreground"
            initial={{ y: 6, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.54, duration: 0.34 }}
          >
            {subline}
          </motion.p>
        </div>

        {/* ── Middle section: detail pill ── */}
        <motion.div
          className="flex items-center justify-center px-8 py-6"
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.64, duration: 0.34 }}
        >
          {state.type === "scheduled" ? (
            <div className="flex items-center gap-2.5 rounded-full border border-border bg-muted/60 px-5 py-2">
              <Calendar className="size-4 shrink-0 text-emerald-500" />
              <span className="text-sm font-medium text-muted-foreground">
                {scheduled?.date} · {scheduled?.time}
              </span>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground/50">
              Showing up consistently is how you win.
            </p>
          )}
        </motion.div>

        <Divider />

        {/* ── Bottom section: CTAs ── */}
        <motion.div
          className="flex flex-col gap-3 px-8 py-8"
          initial={{ y: 8, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.74, duration: 0.34 }}
        >
          {isPublished && (state as { type: "published"; urn?: string | null }).urn && (
            <a
              href={`https://www.linkedin.com/feed/update/${(state as { type: "published"; urn?: string | null }).urn}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0A66C2] px-5 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90 active:opacity-80"
            >
              View on LinkedIn
              <ArrowUpRight className="size-4" />
            </a>
          )}
          <button
            type="button"
            onClick={onClose}
            className="inline-flex w-full items-center justify-center rounded-xl border border-border bg-muted/40 px-5 py-3 text-sm font-medium text-foreground/70 transition-colors hover:bg-muted hover:text-foreground active:scale-[0.98]"
          >
            Back to posts
          </button>

          {state.type === "scheduled" && (
            <p className="mt-1 text-center text-xs text-muted-foreground/40">
              Showing up consistently is how you win.
            </p>
          )}
        </motion.div>
      </div>
    </motion.div>
  )
}
