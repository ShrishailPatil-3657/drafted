"use client"

import { useState } from "react"
import { Plus } from "lucide-react"
import { PostChip } from "./post-chip"
import { DayComposer } from "./day-composer"
import type { BoardHandlers, CalPost, Schedulable } from "./types"

const MAX_CHIPS = 3

export function DayCell({
  day,
  dayKey,
  inMonth,
  isToday,
  isPast,
  posts,
  drafts,
  linkedinConnected,
  handlers,
}: {
  day: Date
  dayKey: string
  inMonth: boolean
  isToday: boolean
  isPast: boolean
  posts: CalPost[]
  drafts: Schedulable[]
  linkedinConnected: boolean
  handlers: BoardHandlers
}) {
  const [expanded, setExpanded] = useState(false)
  const [composing, setComposing] = useState(false)
  const [dragOver, setDragOver] = useState(false)

  const canSchedule = !isPast && drafts.length > 0 && linkedinConnected
  const shown = expanded ? posts : posts.slice(0, MAX_CHIPS)
  const overflow = posts.length - shown.length

  return (
    <div
      onDragOver={(e) => {
        if (handlers.dragId && !isPast) {
          e.preventDefault()
          setDragOver(true)
        }
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault()
        setDragOver(false)
        if (linkedinConnected) void handlers.onDropToDay(day)
      }}
      className={[
        "group relative min-h-24 border-b border-r border-border/60 p-1.5 sm:min-h-28 sm:p-2",
        inMonth ? "" : "bg-muted/30",
        dragOver ? "ring-2 ring-inset ring-primary/50" : "",
      ].join(" ")}
    >
      <div className="mb-1 flex items-center justify-between">
        <span
          className={[
            "grid size-6 place-items-center rounded-full text-xs tabular-nums",
            isToday ? "bg-foreground font-semibold text-background" : "text-muted-foreground",
            inMonth ? "" : "opacity-50",
          ].join(" ")}
        >
          {day.getDate()}
        </span>
        {canSchedule && !composing && (
          <button
            type="button"
            onClick={() => setComposing(true)}
            aria-label="Schedule a post on this day"
            className="grid size-5 place-items-center rounded-md text-muted-foreground opacity-0 transition-opacity hover:bg-muted hover:text-foreground focus-visible:opacity-100 group-hover:opacity-100"
          >
            <Plus className="size-3.5" />
          </button>
        )}
      </div>

      <div className="space-y-1">
        {shown.map((post) => (
          <PostChip
            key={post.id}
            post={post}
            linkedinConnected={linkedinConnected}
            handlers={handlers}
          />
        ))}
        {overflow > 0 && (
          <button
            type="button"
            onClick={() => setExpanded(true)}
            className="w-full rounded-md px-1.5 py-0.5 text-left text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            +{overflow} more
          </button>
        )}
      </div>

      {composing && (
        <DayComposer
          day={day}
          dayKey={dayKey}
          drafts={drafts}
          onClose={() => setComposing(false)}
          onSchedule={handlers.onSchedule}
        />
      )}
    </div>
  )
}
