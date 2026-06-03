"use client"

import { useMemo, useState } from "react"
import {
  CalendarClock,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  Loader2,
  MoreHorizontal,
  Pencil,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
  X,
} from "lucide-react"
import {
  deletePost,
  publishPost,
  retryPublish,
  reworkPost,
  saveDraft,
  schedulePost,
} from "@/actions/posts"
import { ANGLES, angleLabel } from "@/lib/create/angles"
import { STATUS_BADGE, formatScheduled, timeAgo } from "@/lib/posts/format"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

type PostRow = {
  id: string
  content: string
  status: string
  angle: string | null
  source_idea: string | null
  scheduled_for: string | null
  published_at: string | null
  linkedin_post_urn: string | null
  created_at: string
  updated_at: string
}

const TABS = [
  { key: "all", label: "All" },
  { key: "draft", label: "Drafts" },
  { key: "review", label: "Review" },
  { key: "scheduled", label: "Scheduled" },
  { key: "failed", label: "Failed" },
  { key: "published", label: "Published" },
] as const

export function PostsLibrary({
  posts,
  linkedinConnected,
}: {
  posts: PostRow[]
  linkedinConnected: boolean
}) {
  const [list, setList] = useState<PostRow[]>(posts)
  const [tab, setTab] = useState<string>("all")

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: list.length }
    for (const p of list) c[p.status] = (c[p.status] ?? 0) + 1
    return c
  }, [list])

  const visible = useMemo(
    () => (tab === "all" ? list : list.filter((p) => p.status === tab)),
    [list, tab]
  )

  function patch(id: string, fields: Partial<PostRow>) {
    setList((prev) => prev.map((p) => (p.id === id ? { ...p, ...fields } : p)))
  }
  function remove(id: string) {
    setList((prev) => prev.filter((p) => p.id !== id))
  }

  return (
    <div>
      <div className="mb-5 flex flex-wrap gap-1.5">
        {TABS.map((t) => {
          const active = tab === t.key
          const n = counts[t.key] ?? 0
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                active
                  ? "bg-foreground text-background"
                  : "border border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              {t.label}
              <span className={`tabular-nums ${active ? "opacity-70" : "opacity-50"}`}>{n}</span>
            </button>
          )
        })}
      </div>

      {visible.length === 0 ? (
        <p className="rounded-2xl border border-border bg-card/40 p-6 text-center text-sm text-muted-foreground">
          Nothing here yet.
        </p>
      ) : (
        <div className="space-y-3">
          {visible.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              linkedinConnected={linkedinConnected}
              onPatch={(f) => patch(post.id, f)}
              onRemove={() => remove(post.id)}
            />
          ))}
        </div>
      )}
    </div>
  )
}

type Mode = "idle" | "editing" | "scheduling" | "reworking"

function PostCard({
  post,
  linkedinConnected,
  onPatch,
  onRemove,
}: {
  post: PostRow
  linkedinConnected: boolean
  onPatch: (fields: Partial<PostRow>) => void
  onRemove: () => void
}) {
  const [mode, setMode] = useState<Mode>("idle")
  const [draft, setDraft] = useState(post.content)
  const [reworkAngle, setReworkAngle] = useState(post.angle ?? "raw")
  const [extra, setExtra] = useState("")
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  async function run(key: string, fn: () => Promise<void>) {
    setBusy(key)
    setError(null)
    try {
      await fn()
    } finally {
      setBusy(null)
    }
  }

  async function saveEdit() {
    await run("save", async () => {
      const res = await saveDraft({ id: post.id, content: draft })
      if (res.success) {
        onPatch({ content: draft })
        setMode("idle")
      } else setError(res.error)
    })
  }

  async function confirmSchedule(iso: string) {
    await run("schedule", async () => {
      const res = await schedulePost({
        id: post.id,
        content: post.content,
        scheduledFor: iso,
      })
      if (res.success) {
        onPatch({ status: "scheduled", scheduled_for: iso })
        setMode("idle")
      } else setError(res.error)
    })
  }

  async function doRework() {
    await run("rework", async () => {
      const res = await reworkPost({ id: post.id, angle: reworkAngle, extraContext: extra })
      if (res.success) {
        onPatch({ content: res.data.content, angle: reworkAngle })
        setDraft(res.data.content)
        setExtra("")
        setMode("idle")
      } else setError(res.error)
    })
  }

  async function publishNow() {
    await run("publish", async () => {
      const res = await publishPost({ id: post.id, content: post.content })
      if (res.success) onPatch({ status: "published", published_at: new Date().toISOString() })
      else setError(res.error)
    })
  }

  async function doDelete() {
    await run("delete", async () => {
      const res = await deletePost({ id: post.id })
      if (res.success) onRemove()
      else setError(res.error)
    })
  }

  async function doRetry() {
    await run("retry", async () => {
      const res = await retryPublish({ id: post.id })
      if (res.success) onPatch({ status: "scheduled" })
      else setError(res.error)
    })
  }

  async function copyText() {
    try {
      await navigator.clipboard.writeText(post.content)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1500)
    } catch {
      setError("Could not copy.")
    }
  }

  const dateLabel =
    post.status === "scheduled" && post.scheduled_for
      ? `Scheduled ${formatScheduled(post.scheduled_for)}`
      : post.status === "failed"
        ? "Publish failed"
        : post.status === "published" && post.published_at
          ? `Published ${timeAgo(post.published_at)}`
          : `${timeAgo(post.created_at)}`

  return (
    <article className="rounded-2xl border border-border bg-card/40 p-4">
      <div className="mb-2 flex items-center gap-2">
        <span
          className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize ${
            STATUS_BADGE[post.status] ?? "bg-muted text-muted-foreground"
          }`}
        >
          {post.status}
        </span>
        <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium text-primary">
          {angleLabel(post.angle)}
        </span>
        <span className="text-[11px] text-muted-foreground">{dateLabel}</span>

        <div className="ml-auto">
          <DropdownMenu>
            <DropdownMenuTrigger
              className="grid size-7 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              aria-label="Post actions"
            >
              <MoreHorizontal className="size-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {post.status === "failed" && (
                <>
                  <DropdownMenuItem onClick={doRetry}>
                    <RefreshCw className="size-4" /> Retry now
                  </DropdownMenuItem>
                </>
              )}
              {post.status !== "published" && (
                <>
                  <DropdownMenuItem onClick={() => { setDraft(post.content); setMode("editing") }}>
                    <Pencil className="size-4" /> Edit
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setMode("scheduling")}>
                    <CalendarClock className="size-4" />
                    {post.status === "scheduled" ? "Reschedule" : "Schedule"}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setMode("reworking")}>
                    <Sparkles className="size-4" /> Rework
                  </DropdownMenuItem>
                  {linkedinConnected && (
                    <DropdownMenuItem onClick={publishNow}>
                      <Send className="size-4" /> Publish now
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                </>
              )}
              {post.status === "published" && post.linkedin_post_urn && (
                <DropdownMenuItem
                  onClick={() =>
                    window.open(
                      `https://www.linkedin.com/feed/update/${post.linkedin_post_urn}`,
                      "_blank",
                      "noopener"
                    )
                  }
                >
                  <ExternalLink className="size-4" /> View on LinkedIn
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onClick={copyText}>
                <Copy className="size-4" /> {copied ? "Copied" : "Copy text"}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onClick={doDelete}>
                <Trash2 className="size-4" /> Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {mode === "editing" ? (
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          rows={8}
          className="w-full resize-y rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm leading-relaxed outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
        />
      ) : (
        <p className="line-clamp-4 whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">
          {post.content}
        </p>
      )}

      {mode === "scheduling" && (
        <CompactSchedulePicker
          initial={post.scheduled_for ? new Date(post.scheduled_for) : undefined}
          onConfirm={(iso) => confirmSchedule(iso)}
          onCancel={() => setMode("idle")}
          busy={busy === "schedule"}
        />
      )}

      {mode === "reworking" && (
        <div className="mt-3 rounded-xl border border-primary/20 bg-primary/[0.04] p-3">
          <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            Rework as
          </p>
          <div className="flex flex-wrap gap-1.5">
            {ANGLES.map((a) => (
              <button
                key={a.key}
                type="button"
                onClick={() => setReworkAngle(a.key)}
                className={`rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
                  reworkAngle === a.key
                    ? "bg-foreground text-background"
                    : "border border-border text-muted-foreground hover:text-foreground"
                }`}
              >
                {a.label}
              </button>
            ))}
          </div>
          <textarea
            value={extra}
            onChange={(e) => setExtra(e.target.value)}
            rows={2}
            placeholder="Add more context (optional) — a detail, a number, a name…"
            className="mt-2 w-full resize-none rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
          />
          <div className="mt-2 flex gap-2">
            <PillBtn onClick={doRework} disabled={busy === "rework"} primary>
              {busy === "rework" ? <Loader2 className="size-3.5 animate-spin" /> : <Sparkles className="size-3.5" />}
              Regenerate
            </PillBtn>
            <PillBtn onClick={() => setMode("idle")}>
              <X className="size-3.5" /> Cancel
            </PillBtn>
          </div>
        </div>
      )}

      {error && <p className="mt-2 text-xs text-destructive">{error}</p>}

      {mode === "editing" && (
        <div className="mt-3 flex flex-wrap gap-2 border-t border-border/60 pt-3">
          <PillBtn onClick={saveEdit} disabled={busy === "save"} primary>
            {busy === "save" ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5" />}
            Save
          </PillBtn>
          <PillBtn onClick={() => { setDraft(post.content); setMode("idle") }}>
            <X className="size-3.5" /> Cancel
          </PillBtn>
        </div>
      )}
    </article>
  )
}

const COMPACT_TIMES = [
  { label: "7AM", h: 7, m: 0 },
  { label: "9AM", h: 9, m: 0 },
  { label: "12PM", h: 12, m: 0 },
  { label: "5PM", h: 17, m: 0 },
  { label: "8PM", h: 20, m: 0 },
]

function smartDefault(initial?: Date): Date {
  if (initial) return initial
  const now = new Date()
  const t = COMPACT_TIMES.find((s) => {
    const c = new Date()
    c.setHours(s.h, s.m, 0, 0)
    return c.getTime() > now.getTime() + 30 * 60_000
  })
  const d = new Date()
  if (t) {
    d.setHours(t.h, t.m, 0, 0)
  } else {
    d.setDate(d.getDate() + 1)
    d.setHours(9, 0, 0, 0)
  }
  return d
}

function CompactSchedulePicker({
  initial,
  onConfirm,
  onCancel,
  busy,
}: {
  initial?: Date
  onConfirm: (iso: string) => void
  onCancel: () => void
  busy: boolean
}) {
  const [def] = useState(() => smartDefault(initial))
  const [selDate, setSelDate] = useState<Date>(def)
  const [hour, setHour] = useState(def.getHours())
  const [minute, setMinute] = useState(def.getMinutes())
  const [showCal, setShowCal] = useState(false)
  const [showCustom, setShowCustom] = useState(false)
  const [viewYear, setViewYear] = useState(def.getFullYear())
  const [viewMonth, setViewMonth] = useState(def.getMonth())

  const today = useMemo(() => { const d = new Date(); d.setHours(0, 0, 0, 0); return d }, [])

  const totalDays = new Date(viewYear, viewMonth + 1, 0).getDate()
  const startOffset = (() => {
    const d = new Date(viewYear, viewMonth, 1).getDay()
    return d === 0 ? 6 : d - 1
  })()
  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  })
  const dateChipLabel = selDate.toLocaleDateString("en-US", { month: "short", day: "numeric" })

  function prevMonth() {
    if (viewMonth === 0) { setViewMonth(11); setViewYear((y) => y - 1) }
    else setViewMonth((m) => m - 1)
  }
  function nextMonth() {
    if (viewMonth === 11) { setViewMonth(0); setViewYear((y) => y + 1) }
    else setViewMonth((m) => m + 1)
  }
  function selectDay(day: number) {
    const d = new Date(viewYear, viewMonth, day)
    if (d < today) return
    setSelDate(d)
    setShowCal(false)
  }
  function confirm() {
    const d = new Date(selDate)
    d.setHours(hour, minute, 0, 0)
    onConfirm(d.toISOString())
  }

  return (
    <div className="relative mt-3">
      <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border/70 bg-muted/10 px-3 py-2">
        {/* Date chip */}
        <button
          type="button"
          onClick={() => setShowCal((v) => !v)}
          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
            showCal
              ? "border-foreground/40 bg-foreground text-background"
              : "border-border/70 text-foreground/80 hover:border-foreground/30 hover:text-foreground"
          }`}
        >
          <CalendarClock className="size-3" />
          {dateChipLabel}
          <ChevronDown className="size-2.5 opacity-50" />
        </button>

        {/* Time chips */}
        {COMPACT_TIMES.map((t) => {
          const active = hour === t.h && minute === t.m
          return (
            <button
              key={t.label}
              type="button"
              onClick={() => { setHour(t.h); setMinute(t.m) }}
              className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                active
                  ? "border-transparent bg-foreground text-background"
                  : "border-border/70 text-muted-foreground hover:border-foreground/30 hover:text-foreground"
              }`}
            >
              {t.label}
            </button>
          )
        })}

        {/* Custom time */}
        {showCustom ? (
          <input
            type="time"
            autoFocus
            value={`${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`}
            onChange={(e) => {
              const parts = e.target.value.split(":")
              const h = parseInt(parts[0] ?? "", 10)
              const m = parseInt(parts[1] ?? "", 10)
              if (!isNaN(h) && !isNaN(m)) { setHour(h); setMinute(m) }
            }}
            onBlur={() => setShowCustom(false)}
            className="rounded-full border border-foreground/40 bg-foreground/10 px-2.5 py-1 text-xs font-medium text-foreground outline-none focus:border-foreground/60 scheme-dark"
          />
        ) : (
          <button
            type="button"
            onClick={() => { setShowCustom(true) }}
            className="rounded-full border border-border/70 px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
          >
            Custom
          </button>
        )}

        <span className="h-3.5 w-px bg-border/60" />

        {/* Confirm */}
        <button
          type="button"
          onClick={confirm}
          disabled={busy}
          className="inline-flex items-center gap-1.5 rounded-full bg-foreground px-3 py-1 text-xs font-semibold text-background transition-transform active:scale-95 disabled:opacity-50"
        >
          {busy ? <Loader2 className="size-3 animate-spin" /> : <Check className="size-3" />}
          Schedule it
        </button>

        {/* Dismiss */}
        <button
          type="button"
          onClick={onCancel}
          className="ml-auto grid size-5 place-items-center rounded-md text-muted-foreground transition-colors hover:text-foreground"
        >
          <X className="size-3.5" />
        </button>
      </div>

      {/* Mini calendar popover */}
      {showCal && (
        <div className="absolute left-0 top-full z-20 mt-1 w-60 rounded-xl border border-border bg-popover p-3 shadow-xl">
          <div className="mb-2 flex items-center justify-between">
            <button
              type="button"
              onClick={prevMonth}
              className="grid size-6 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <ChevronLeft className="size-3.5" />
            </button>
            <span className="text-xs font-medium">{monthLabel}</span>
            <button
              type="button"
              onClick={nextMonth}
              className="grid size-6 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <ChevronRight className="size-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-7">
            {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
              <div key={i} className="py-1 text-center text-[9px] font-medium text-muted-foreground/50">
                {d}
              </div>
            ))}
            {Array.from({ length: startOffset }).map((_, i) => <div key={`p-${i}`} />)}
            {Array.from({ length: totalDays }).map((_, i) => {
              const day = i + 1
              const d = new Date(viewYear, viewMonth, day)
              const past = d < today
              const sel =
                selDate.getDate() === day &&
                selDate.getMonth() === viewMonth &&
                selDate.getFullYear() === viewYear
              const isToday = d.getTime() === today.getTime()
              return (
                <button
                  key={day}
                  type="button"
                  disabled={past}
                  onClick={() => selectDay(day)}
                  className={[
                    "mx-auto my-0.5 flex size-7 items-center justify-center rounded-full text-[11px] font-medium transition-colors",
                    sel
                      ? "bg-foreground text-background"
                      : isToday
                        ? "ring-1 ring-foreground/30 text-foreground"
                        : past
                          ? "cursor-not-allowed text-muted-foreground/25"
                          : "text-foreground/80 hover:bg-muted",
                  ].join(" ")}
                >
                  {day}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

function PillBtn({
  children,
  onClick,
  disabled,
  primary,
}: {
  children: React.ReactNode
  onClick: () => void
  disabled?: boolean
  primary?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-50 ${
        primary
          ? "bg-foreground text-background active:scale-95"
          : "border border-border text-foreground/80 hover:text-foreground"
      }`}
    >
      {children}
    </button>
  )
}

