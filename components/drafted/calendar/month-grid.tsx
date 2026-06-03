"use client"

import { localDayKey } from "@/lib/posts/format"
import { DayCell } from "./day-cell"
import type { BoardHandlers, CalPost, Schedulable } from "./types"

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]

export function MonthGrid({
  weeks,
  cursorMonth,
  today,
  postsByDay,
  drafts,
  linkedinConnected,
  handlers,
}: {
  weeks: Date[][]
  cursorMonth: number
  today: Date
  postsByDay: Map<string, CalPost[]>
  drafts: Schedulable[]
  linkedinConnected: boolean
  handlers: BoardHandlers
}) {
  const todayKey = localDayKey(today)

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card/40">
      <div className="grid grid-cols-7 border-b border-border/60">
        {WEEKDAYS.map((d) => (
          <div
            key={d}
            className="px-2 py-2 text-center text-[11px] font-medium uppercase tracking-wider text-muted-foreground"
          >
            <span className="hidden sm:inline">{d}</span>
            <span className="sm:hidden">{d[0]}</span>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7">
        {weeks.flat().map((day) => {
          const key = localDayKey(day)
          return (
            <DayCell
              key={key}
              day={day}
              dayKey={key}
              inMonth={day.getMonth() === cursorMonth}
              isToday={key === todayKey}
              isPast={day.getTime() < new Date(todayKey).getTime()}
              posts={postsByDay.get(key) ?? []}
              drafts={drafts}
              linkedinConnected={linkedinConnected}
              handlers={handlers}
            />
          )
        })}
      </div>
    </div>
  )
}
