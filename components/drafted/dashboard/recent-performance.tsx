"use client"

import { useState, useTransition } from "react"
import { ThumbsDown, ThumbsUp } from "lucide-react"
import { motion, useReducedMotion } from "framer-motion"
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

function PostRow({ post }: { post: RealPost }) {
  const [signal, setSignal] = useState(post.quality_signal)
  const [pending, start] = useTransition()
  const daysAgo = Math.floor((Date.now() - new Date(post.published_at).getTime()) / 86_400_000)

  async function rate(s: 'good' | 'bad') {
    setSignal(s)
    start(async () => {
      await ratePost({ id: post.id, signal: s })
    })
  }

  return (
    <div className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-5 py-4 border-b border-border/50 last:border-0">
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
            onClick={() => rate('good')}
            disabled={pending}
            title="This landed"
            className="grid size-7 place-items-center rounded-full text-muted-foreground/60 transition-colors hover:bg-signal/10 hover:text-signal disabled:opacity-40"
          >
            <ThumbsUp className="size-3.5" />
          </button>
          <button
            onClick={() => rate('bad')}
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
        <p className="mt-1 text-xs text-muted-foreground/70">Rate each post to train your voice signal</p>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border/70 bg-card/40">
        {posts.map((p) => (
          <PostRow key={p.id} post={p} />
        ))}
      </div>
    </motion.section>
  )
}
