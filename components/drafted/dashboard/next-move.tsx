"use client"

import Link from "next/link"
import { ArrowRight, PenLine } from "lucide-react"
import { motion, useReducedMotion } from "framer-motion"
import type { NextMove as NextMoveData } from "@/lib/dashboard/mock-data"

function QueueLine({ queue }: { queue: NonNullable<NextMoveData>["queue"] }) {
  const bits: string[] = []
  if (queue.drafts > 0) {
    bits.push(`${queue.drafts} more draft${queue.drafts === 1 ? "" : "s"} waiting`)
  }
  if (queue.scheduledThisWeek > 0) {
    bits.push(`${queue.scheduledThisWeek} scheduled this week`)
  }
  if (queue.lastPublishedDaysAgo != null) {
    bits.push(
      queue.lastPublishedDaysAgo === 0
        ? "last published today"
        : `last published ${queue.lastPublishedDaysAgo}d ago`,
    )
  }
  if (bits.length === 0) return null
  return (
    <p className="mt-4 border-t border-border/50 pt-3.5 text-xs text-muted-foreground/70">
      {bits.join(" · ")}
    </p>
  )
}

export function NextMove({ data }: { data: NextMoveData }) {
  const reduce = useReducedMotion()

  return (
    <motion.section
      initial={reduce ? false : { opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.4 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      className="rounded-2xl border border-border/70 bg-card/40 p-5"
    >
      <p className="text-[10px] font-medium uppercase tracking-[0.13em] text-muted-foreground/70">
        Your next move
      </p>

      {data ? (
        <>
          <p className="mt-3 max-w-[34ch] text-[1.1rem] font-semibold leading-snug tracking-tight">
            &ldquo;{data.excerpt}&rdquo;
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Link
              href="/dashboard/review"
              className="group inline-flex items-center gap-2 rounded-full bg-foreground py-2.5 pl-4 pr-2.5 text-sm font-semibold text-background transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]"
            >
              Review &amp; approve
              <span className="grid size-5 place-items-center rounded-full bg-background/15 transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-0.5">
                <ArrowRight className="size-3" />
              </span>
            </Link>
          </div>

          <QueueLine queue={data.queue} />
        </>
      ) : (
        <>
          <p className="mt-3 max-w-[34ch] text-[1.1rem] font-semibold leading-snug tracking-tight">
            Nothing in review. Want to draft today&rsquo;s post?
          </p>
          <div className="mt-4">
            <Link
              href="/dashboard/create"
              className="group inline-flex items-center gap-2 rounded-full bg-foreground py-2.5 pl-4 pr-2.5 text-sm font-semibold text-background transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]"
            >
              Draft a post
              <span className="grid size-5 place-items-center rounded-full bg-background/15 transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-0.5">
                <PenLine className="size-3" />
              </span>
            </Link>
          </div>
          <p className="mt-3 text-xs text-muted-foreground/60">
            Not sure what to write?{" "}
            <Link
              href="/dashboard/create"
              className="underline underline-offset-2 transition-colors hover:text-muted-foreground"
            >
              Get ideas first →
            </Link>
          </p>
        </>
      )}
    </motion.section>
  )
}
