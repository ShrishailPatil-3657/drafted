"use client"

import { PenLine } from "lucide-react"
import { motion, useReducedMotion } from "framer-motion"
import { getPipeline } from "@/lib/dashboard/mock-data"

// Status dots convey real pipeline stage (used once per column, sparingly).
// Color is rationed: only Published — the positive endpoint — gets the signal.
const COLUMN_DOT: Record<string, string> = {
  draft: "bg-muted-foreground/40",
  review: "bg-muted-foreground/60",
  scheduled: "bg-foreground/70",
  published: "bg-signal",
}

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime()
  const m = Math.floor(diff / 60000)
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  return `${Math.floor(h / 24)}d ago`
}

function formatScheduled(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("en-US", { weekday: "short", hour: "numeric", minute: "2-digit" })
}

function PostCard({ excerpt, tags, date }: { excerpt: string; tags: string[]; date: string }) {
  return (
    <div className="cursor-pointer rounded-xl border border-border/50 bg-background/40 p-3 transition-all duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] hover:-translate-y-0.5 hover:border-border">
      <p className="line-clamp-2 text-[13px] font-medium leading-relaxed">{excerpt}</p>
      <div className="mt-3 flex items-end justify-between gap-2">
        <p className="text-[10px] leading-relaxed text-muted-foreground/55">{tags.join(" · ")}</p>
        <span className="shrink-0 font-mono text-[10px] text-muted-foreground/50">{date}</span>
      </div>
    </div>
  )
}

function Column({ columnKey, label, count, children }: { columnKey: string; label: string; count: number; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border/70 bg-card/40 p-3.5">
      <div className="flex items-center gap-2">
        <span className={`size-1.5 shrink-0 rounded-full ${COLUMN_DOT[columnKey] ?? "bg-muted-foreground/40"}`} />
        <span className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">{label}</span>
        <span className="ml-0.5 rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium tabular-nums text-muted-foreground">{count}</span>
      </div>
      <div className="flex flex-col gap-2">{children}</div>
    </div>
  )
}

export function ContentPipeline() {
  const reduce = useReducedMotion()
  const { draft, review, scheduled, published } = getPipeline()

  return (
    <motion.section
      initial={reduce ? false : { opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      className="flex flex-col gap-3.5"
    >
      <div className="flex items-end justify-between">
        <div>
          <h2 className="font-display text-base font-semibold tracking-tight">Content pipeline</h2>
          <p className="mt-1 text-xs text-muted-foreground/70">From idea to published, at a glance</p>
        </div>
        <button className="inline-flex items-center gap-1.5 rounded-full border border-border px-3.5 py-2 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground">
          <PenLine className="size-3.5" />
          New post
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 @[800px]/main:grid-cols-2 @[1200px]/main:grid-cols-4">
        <Column columnKey="draft" label="Draft" count={draft.length}>
          {draft.map((p) => <PostCard key={p.id} excerpt={p.excerpt} tags={p.tags} date={timeAgo(p.createdAt)} />)}
        </Column>
        <Column columnKey="review" label="Review" count={review.length}>
          {review.map((p) => <PostCard key={p.id} excerpt={p.excerpt} tags={p.tags} date={timeAgo(p.createdAt)} />)}
        </Column>
        <Column columnKey="scheduled" label="Scheduled" count={scheduled.length}>
          {scheduled.map((p) => <PostCard key={p.id} excerpt={p.excerpt} tags={p.tags} date={formatScheduled(p.scheduledFor)} />)}
        </Column>
        <Column columnKey="published" label="Published" count={published.length}>
          {published.map((p) => <PostCard key={p.id} excerpt={p.excerpt} tags={p.tags} date={timeAgo(p.publishedAt)} />)}
        </Column>
      </div>
    </motion.section>
  )
}
