"use client"

import { useRef, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { ExternalLink, PenLine, Pencil } from "lucide-react"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import type { Pipeline } from "@/lib/dashboard/mock-data"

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

function linkedInUrl(urn: string): string {
  return `https://www.linkedin.com/feed/update/${encodeURIComponent(urn)}/`
}

type PostCardProps = {
  postId: string
  excerpt: string
  tags: string[]
  date: string
  status: "draft" | "review" | "scheduled" | "published"
  linkedinPostUrn?: string | null
  index?: number
}

function PostCard({ postId, excerpt, tags, date, status, linkedinPostUrn, index = 0 }: PostCardProps) {
  const reduce = useReducedMotion()
  const delay = index * 0.055
  const router = useRouter()
  const [menuOpen, setMenuOpen] = useState(false)
  const cardRef = useRef<HTMLDivElement>(null)

  function handleClick() {
    if (status !== "published") {
      router.push(`/dashboard/create?postId=${postId}`)
      return
    }
    setMenuOpen((v) => !v)
  }

  return (
    <div className="relative">
      <motion.div
        ref={cardRef}
        layout
        initial={reduce ? false : { opacity: 0, y: 14, scale: 0.96 }}
        animate={{
          opacity: 1,
          y: 0,
          scale: 1,
          boxShadow: reduce
            ? "0 0 0 0px rgba(255,255,255,0)"
            : [
                "0 0 0 0px rgba(255,255,255,0)",
                "0 0 0 1.5px rgba(255,255,255,0.13)",
                "0 0 0 0px rgba(255,255,255,0)",
              ],
        }}
        exit={{ opacity: 0, scale: 0.95, y: -6, transition: { duration: 0.16, ease: "easeIn" } }}
        transition={{
          opacity: { duration: 0.4, ease: [0.16, 1, 0.3, 1], delay },
          y: { duration: 0.5, ease: [0.16, 1, 0.3, 1], delay },
          scale: { duration: 0.5, ease: [0.16, 1, 0.3, 1], delay },
          boxShadow: { delay: delay + 0.35, duration: 1.1, ease: "easeOut" },
          layout: { duration: 0.3, ease: [0.16, 1, 0.3, 1] },
        }}
        whileHover={reduce ? undefined : { y: -2, transition: { duration: 0.2 } }}
        onClick={handleClick}
        className="cursor-pointer rounded-xl border border-border/50 bg-background/40 p-3 hover:border-border select-none"
      >
        <p className="line-clamp-2 text-[13px] font-medium leading-relaxed">{excerpt}</p>
        <div className="mt-3 flex items-end justify-between gap-2">
          <p className="text-[10px] leading-relaxed text-muted-foreground/55">{tags.join(" · ")}</p>
          <span className="shrink-0 font-mono text-[10px] text-muted-foreground/50">{date}</span>
        </div>
      </motion.div>

      {/* Published post action menu */}
      <AnimatePresence>
        {menuOpen && (
          <>
            {/* backdrop to dismiss */}
            <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: -4 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: -4 }}
              transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
              className="absolute left-0 top-full z-20 mt-1.5 w-full min-w-44 overflow-hidden rounded-xl border border-border/70 bg-popover shadow-lg"
            >
              {linkedinPostUrn ? (
                <a
                  href={linkedInUrl(linkedinPostUrn)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-3 text-[13px] font-medium transition-colors hover:bg-muted/60"
                >
                  <ExternalLink className="size-3.5 shrink-0 text-muted-foreground" />
                  View on LinkedIn
                </a>
              ) : (
                <div className="px-4 py-3 text-[12px] text-muted-foreground/60">
                  No LinkedIn link available
                </div>
              )}
              <button
                onClick={() => {
                  setMenuOpen(false)
                  router.push(`/dashboard/create?postId=${postId}`)
                }}
                className="flex w-full items-center gap-2.5 border-t border-border/50 px-4 py-3 text-[13px] font-medium transition-colors hover:bg-muted/60"
              >
                <Pencil className="size-3.5 shrink-0 text-muted-foreground" />
                Open in editor
              </button>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}

function Column({
  columnKey,
  label,
  count,
  children,
}: {
  columnKey: string
  label: string
  count: number
  children: React.ReactNode
}) {
  const reduce = useReducedMotion()

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border/70 bg-card/40 p-3.5">
      <div className="flex items-center gap-2">
        <span className={`size-1.5 shrink-0 rounded-full ${COLUMN_DOT[columnKey] ?? "bg-muted-foreground/40"}`} />
        <span className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">{label}</span>
        {/* count badge flips in when it changes */}
        <AnimatePresence mode="wait">
          <motion.span
            key={count}
            initial={reduce ? false : { opacity: 0, scale: 0.65 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.65 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="ml-0.5 rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium tabular-nums text-muted-foreground"
          >
            {count}
          </motion.span>
        </AnimatePresence>
      </div>

      <div className="flex h-72 flex-col gap-2 overflow-y-auto pr-0.5">
        {/* empty state fades in/out independently */}
        <AnimatePresence>
          {count === 0 && (
            <motion.p
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="py-4 text-center text-[12px] text-muted-foreground/40"
            >
              No posts yet
            </motion.p>
          )}
        </AnimatePresence>

        {/* cards animate individually; AnimatePresence tracks by key (post id) */}
        <AnimatePresence mode="popLayout" initial={false}>
          {count > 0 && children}
        </AnimatePresence>
      </div>
    </div>
  )
}

export function ContentPipeline({ data }: { data: Pipeline }) {
  const reduce = useReducedMotion()
  const { draft, review, scheduled, published } = data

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
        <Link
          href="/dashboard/posts"
          className="inline-flex items-center gap-1.5 rounded-full border border-border px-3.5 py-2 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <PenLine className="size-3.5" />
          New post
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-3 @[800px]/main:grid-cols-2 @[1200px]/main:grid-cols-4">
        <Column columnKey="draft" label="Draft" count={draft.length}>
          {draft.map((p, i) => (
            <PostCard key={p.id} postId={p.id} status="draft" excerpt={p.excerpt} tags={p.tags} date={timeAgo(p.createdAt)} index={i} />
          ))}
        </Column>
        <Column columnKey="review" label="Needs Review" count={review.length}>
          {review.map((p, i) => (
            <PostCard key={p.id} postId={p.id} status="review" excerpt={p.excerpt} tags={p.tags} date={timeAgo(p.createdAt)} index={i} />
          ))}
        </Column>
        <Column columnKey="scheduled" label="Scheduled" count={scheduled.length}>
          {scheduled.map((p, i) => (
            <PostCard key={p.id} postId={p.id} status="scheduled" excerpt={p.excerpt} tags={p.tags} date={formatScheduled(p.scheduledFor)} index={i} />
          ))}
        </Column>
        <Column columnKey="published" label="Published" count={published.length}>
          {published.map((p, i) => (
            <PostCard key={p.id} postId={p.id} status="published" linkedinPostUrn={p.linkedinPostUrn} excerpt={p.excerpt} tags={p.tags} date={timeAgo(p.publishedAt)} index={i} />
          ))}
        </Column>
      </div>
    </motion.section>
  )
}
