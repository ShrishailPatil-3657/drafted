"use client"

import { useCallback, useMemo, useState } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import {
  deletePost,
  publishPost,
  reschedulePost,
  retryPublish,
  schedulePost,
  unschedulePost,
} from "@/actions/posts"
import { localDayKey } from "@/lib/posts/format"
import { MonthGrid } from "./month-grid"
import { Agenda } from "./agenda"
import type { CalPost, Schedulable } from "./types"

/** Monday-first matrix of whole weeks covering the given month. */
function buildWeeks(cursor: Date): Date[][] {
  const year = cursor.getFullYear()
  const month = cursor.getMonth()
  const first = new Date(year, month, 1)
  // JS: 0=Sun..6=Sat. Shift so Monday=0.
  const lead = (first.getDay() + 6) % 7
  const start = new Date(year, month, 1 - lead)

  const weeks: Date[][] = []
  const cell = new Date(start)
  // 6 weeks always covers any month; trim trailing empty week below.
  for (let w = 0; w < 6; w++) {
    const week: Date[] = []
    for (let d = 0; d < 7; d++) {
      week.push(new Date(cell))
      cell.setDate(cell.getDate() + 1)
    }
    weeks.push(week)
  }
  // Drop a trailing week that's entirely in the next month.
  const last = weeks[weeks.length - 1]
  if (last && last.every((day) => day.getMonth() !== month)) weeks.pop()
  return weeks
}

/** ISO for the target day, keeping the source post's clock time. */
function moveToDay(post: CalPost, day: Date): string {
  const base = post.scheduled_for ? new Date(post.scheduled_for) : new Date()
  const next = new Date(day)
  next.setHours(base.getHours(), base.getMinutes(), 0, 0)
  // Never land in the past — nudge a couple minutes ahead if needed.
  if (next.getTime() <= Date.now()) next.setTime(Date.now() + 2 * 60_000)
  return next.toISOString()
}

export function CalendarBoard({
  posts,
  schedulable,
  linkedinConnected,
}: {
  posts: CalPost[]
  schedulable: Schedulable[]
  linkedinConnected: boolean
}) {
  const today = useMemo(() => new Date(), [])
  const [cursor, setCursor] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1))
  const [list, setList] = useState<CalPost[]>(posts)
  const [drafts, setDrafts] = useState<Schedulable[]>(schedulable)
  const [dragId, setDragId] = useState<string | null>(null)

  const weeks = useMemo(() => buildWeeks(cursor), [cursor])

  const postsByDay = useMemo(() => {
    const map = new Map<string, CalPost[]>()
    for (const p of list) {
      const when = p.scheduled_for ?? p.published_at
      if (!when) continue
      const key = localDayKey(new Date(when))
      const arr = map.get(key)
      if (arr) arr.push(p)
      else map.set(key, [p])
    }
    return map
  }, [list])

  const upcoming = useMemo(
    () =>
      list
        .filter((p) => (p.status === "scheduled" || p.status === "publishing") && p.scheduled_for)
        .sort((a, b) => (a.scheduled_for ?? "").localeCompare(b.scheduled_for ?? "")),
    [list]
  )

  const patch = useCallback((id: string, fields: Partial<CalPost>) => {
    setList((prev) => prev.map((p) => (p.id === id ? { ...p, ...fields } : p)))
  }, [])

  // ── Mutations (optimistic-ish: apply on success) ────────────────────────

  const onSchedule = useCallback(
    async (draftId: string, iso: string): Promise<string | null> => {
      const draft = drafts.find((d) => d.id === draftId)
      if (!draft) return "That draft is gone."
      const res = await schedulePost({ id: draftId, content: draft.content, scheduledFor: iso })
      if (!res.success) return res.error
      setDrafts((prev) => prev.filter((d) => d.id !== draftId))
      setList((prev) => [
        ...prev,
        {
          id: draft.id,
          content: draft.content,
          status: "scheduled",
          angle: draft.angle,
          scheduled_for: iso,
          published_at: null,
          linkedin_post_urn: null,
          publish_error: null,
          created_at: new Date().toISOString(),
        },
      ])
      return null
    },
    [drafts]
  )

  const onReschedule = useCallback(
    async (id: string, iso: string): Promise<string | null> => {
      const res = await reschedulePost({ id, scheduledFor: iso })
      if (!res.success) return res.error
      patch(id, { status: "scheduled", scheduled_for: iso, publish_error: null })
      return null
    },
    [patch]
  )

  const onDropToDay = useCallback(
    async (day: Date) => {
      if (!dragId) return
      const post = list.find((p) => p.id === dragId)
      setDragId(null)
      if (!post) return
      const iso = moveToDay(post, day)
      await onReschedule(post.id, iso)
    },
    [dragId, list, onReschedule]
  )

  const onPublishNow = useCallback(
    async (id: string): Promise<string | null> => {
      const post = list.find((p) => p.id === id)
      if (!post) return "That post is gone."
      const res = await publishPost({ id, content: post.content })
      if (!res.success) return res.error
      patch(id, { status: "published", published_at: new Date().toISOString(), scheduled_for: null })
      return null
    },
    [list, patch]
  )

  const onUnschedule = useCallback(
    async (id: string): Promise<string | null> => {
      const post = list.find((p) => p.id === id)
      const res = await unschedulePost({ id })
      if (!res.success) return res.error
      setList((prev) => prev.filter((p) => p.id !== id))
      if (post) setDrafts((prev) => [{ id: post.id, content: post.content, status: "draft", angle: post.angle }, ...prev])
      return null
    },
    [list]
  )

  const onRetry = useCallback(
    async (id: string): Promise<string | null> => {
      const res = await retryPublish({ id })
      if (!res.success) return res.error
      patch(id, { status: "scheduled", scheduled_for: new Date().toISOString(), publish_error: null })
      return null
    },
    [patch]
  )

  const onDelete = useCallback(
    async (id: string): Promise<string | null> => {
      const res = await deletePost({ id })
      if (!res.success) return res.error
      setList((prev) => prev.filter((p) => p.id !== id))
      return null
    },
    []
  )

  const monthLabel = cursor.toLocaleDateString("en-US", { month: "long", year: "numeric" })
  const goToday = () => setCursor(new Date(today.getFullYear(), today.getMonth(), 1))
  const step = (delta: number) => setCursor((c) => new Date(c.getFullYear(), c.getMonth() + delta, 1))

  const handlers = {
    onSchedule,
    onReschedule,
    onPublishNow,
    onUnschedule,
    onRetry,
    onDelete,
    onDropToDay,
    setDragId,
    dragId,
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_18rem]">
      <section>
        <div className="mb-3 flex items-center gap-2">
          <h2 className="text-lg font-semibold tracking-tight">{monthLabel}</h2>
          <div className="ml-auto flex items-center gap-1">
            <button
              type="button"
              onClick={() => step(-1)}
              aria-label="Previous month"
              className="grid size-8 place-items-center rounded-lg border border-border text-muted-foreground transition-colors hover:text-foreground"
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              type="button"
              onClick={goToday}
              className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-foreground/80 transition-colors hover:text-foreground"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => step(1)}
              aria-label="Next month"
              className="grid size-8 place-items-center rounded-lg border border-border text-muted-foreground transition-colors hover:text-foreground"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
        </div>

        <MonthGrid
          weeks={weeks}
          cursorMonth={cursor.getMonth()}
          today={today}
          postsByDay={postsByDay}
          drafts={drafts}
          linkedinConnected={linkedinConnected}
          handlers={handlers}
        />
      </section>

      <Agenda
        upcoming={upcoming}
        linkedinConnected={linkedinConnected}
        handlers={handlers}
      />
    </div>
  )
}
