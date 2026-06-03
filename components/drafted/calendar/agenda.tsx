"use client"

import { useState } from "react"
import { CalendarClock } from "lucide-react"
import { formatTime, localDayKey } from "@/lib/posts/format"
import { PostPopover } from "./post-popover"
import type { BoardHandlers, CalPost } from "./types"

function dayHeading(iso: string): string {
  const d = new Date(iso)
  const todayKey = localDayKey(new Date())
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  const key = localDayKey(d)
  if (key === todayKey) return "Today"
  if (key === localDayKey(tomorrow)) return "Tomorrow"
  return d.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" })
}

export function Agenda({
  upcoming,
  linkedinConnected,
  handlers,
}: {
  upcoming: CalPost[]
  linkedinConnected: boolean
  handlers: BoardHandlers
}) {
  const [openId, setOpenId] = useState<string | null>(null)

  // Group consecutive items by their day heading.
  const groups: { heading: string; items: CalPost[] }[] = []
  for (const post of upcoming) {
    if (!post.scheduled_for) continue
    const heading = dayHeading(post.scheduled_for)
    const last = groups[groups.length - 1]
    if (last && last.heading === heading) last.items.push(post)
    else groups.push({ heading, items: [post] })
  }

  return (
    <aside>
      <h2 className="mb-3 text-lg font-semibold tracking-tight">Coming up</h2>

      {groups.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card/40 p-5 text-center">
          <CalendarClock className="mx-auto size-5 text-muted-foreground" />
          <p className="mt-2 text-sm font-medium">Nothing scheduled.</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Hover a day and hit + to queue a draft.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {groups.map((group) => (
            <div key={group.heading}>
              <p className="mb-1.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                {group.heading}
              </p>
              <div className="space-y-1.5">
                {group.items.map((post) => (
                  <div key={post.id} className="relative">
                    <button
                      type="button"
                      onClick={() => setOpenId((v) => (v === post.id ? null : post.id))}
                      className="flex w-full items-start gap-2 rounded-xl border border-border bg-card/40 p-2.5 text-left transition-colors hover:border-foreground/20"
                    >
                      <span className="mt-0.5 shrink-0 text-[11px] font-medium tabular-nums text-muted-foreground">
                        {post.scheduled_for ? formatTime(post.scheduled_for) : ""}
                      </span>
                      <span className="line-clamp-2 text-xs leading-relaxed text-foreground/90">
                        {post.content.replace(/\s+/g, " ").trim() || "Untitled"}
                      </span>
                    </button>
                    {openId === post.id && (
                      <PostPopover
                        post={post}
                        linkedinConnected={linkedinConnected}
                        handlers={handlers}
                        onClose={() => setOpenId(null)}
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </aside>
  )
}
