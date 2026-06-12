"use client"

import { useRef, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { ExternalLink, Pencil, ThumbsDown, ThumbsUp } from "lucide-react"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { ratePost } from "@/actions/posts"
import type { RealPost } from "@/lib/dashboard/mock-data"

function excerpt(content: string, max = 80): string {
  const first = content.trim().split('\n')[0] ?? content.trim()
  return first.length > max ? `${first.slice(0, max).trim()}…` : first
}

function QualityBadge({ signal }: { signal: string | null }) {
  if (signal === 'good')
    return (
      <span className="rounded-full border border-signal/30 bg-signal/10 px-2 py-0.5 text-[0.6rem] font-semibold uppercase tracking-wide text-signal">
        Good
      </span>
    )
  if (signal === 'bad')
    return (
      <span className="rounded-full border border-destructive/30 bg-destructive/5 px-2 py-0.5 text-[0.6rem] font-semibold uppercase tracking-wide text-destructive">
        Missed
      </span>
    )
  return null
}

function linkedInUrl(urn: string): string {
  return `https://www.linkedin.com/feed/update/${encodeURIComponent(urn)}/`
}

function PostRow({ post }: { post: RealPost }) {
  const [signal, setSignal] = useState(post.quality_signal)
  const [pending, start] = useTransition()
  const [menuOpen, setMenuOpen] = useState(false)
  const router = useRouter()
  const rowRef = useRef<HTMLDivElement>(null)
  const daysAgo = Math.floor((Date.now() - new Date(post.published_at).getTime()) / 86_400_000)

  async function rate(s: 'good' | 'bad', e: React.MouseEvent) {
    e.stopPropagation()
    setSignal(s)
    start(async () => {
      await ratePost({ id: post.id, signal: s })
    })
  }

  return (
    <div
      ref={rowRef}
      className="relative grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-5 py-4 border-b border-border/50 last:border-0 cursor-pointer hover:bg-muted/30 transition-colors"
      onClick={() => setMenuOpen((v) => !v)}
    >
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-2 text-sm font-medium truncate">
          {excerpt(post.content)}
          <QualityBadge signal={signal} />
        </p>
        <p className="mt-0.5 text-[0.68rem] text-muted-foreground/60">
          {daysAgo === 0 ? 'Today' : daysAgo === 1 ? 'Yesterday' : `${daysAgo} days ago`}
        </p>
      </div>

      {signal === null ? (
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={(e) => rate('good', e)}
            disabled={pending}
            title="This landed"
            className="grid size-7 place-items-center rounded-full text-muted-foreground/60 transition-colors hover:bg-signal/10 hover:text-signal disabled:opacity-40"
          >
            <ThumbsUp className="size-3.5" />
          </button>
          <button
            onClick={(e) => rate('bad', e)}
            disabled={pending}
            title="Missed"
            className="grid size-7 place-items-center rounded-full text-muted-foreground/60 transition-colors hover:bg-destructive/10 hover:text-destructive disabled:opacity-40"
          >
            <ThumbsDown className="size-3.5" />
          </button>
        </div>
      ) : (
        <div className="w-16" />
      )}

      {/* Action popover */}
      <AnimatePresence>
        {menuOpen && (
          <>
            <div className="fixed inset-0 z-10" onClick={(e) => { e.stopPropagation(); setMenuOpen(false) }} />
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: -4 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: -4 }}
              transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
              className="absolute left-4 top-full z-20 mt-1.5 min-w-44 overflow-hidden rounded-xl border border-border/70 bg-popover shadow-lg"
              onClick={(e) => e.stopPropagation()}
            >
              {post.linkedin_post_urn ? (
                <a
                  href={linkedInUrl(post.linkedin_post_urn)}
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
                  router.push(`/dashboard/create?postId=${post.id}`)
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

export function RecentPerformance({ posts }: { posts: RealPost[] }) {
  const reduce = useReducedMotion()

  if (posts.length === 0) {
    return (
      <motion.section
        initial={reduce ? false : { opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      >
        <div className="mb-3.5">
          <h2 className="font-display text-base font-semibold tracking-tight">Recent posts</h2>
          <p className="mt-1 text-xs text-muted-foreground/70">Rate your posts to train your voice signal</p>
        </div>
        <div className="rounded-2xl border border-border/70 bg-card/40 px-5 py-8 text-center">
          <p className="text-sm text-muted-foreground">No published posts yet. Publish one to start building your signal.</p>
        </div>
      </motion.section>
    )
  }

  return (
    <motion.section
      initial={reduce ? false : { opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className="mb-3.5">
        <h2 className="font-display text-base font-semibold tracking-tight">Recent posts</h2>
        <p className="mt-1 text-xs text-muted-foreground/70">Click a post to open or view on LinkedIn</p>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border/70 bg-card/40">
        {posts.map((p) => (
          <PostRow key={p.id} post={p} />
        ))}
      </div>
    </motion.section>
  )
}
