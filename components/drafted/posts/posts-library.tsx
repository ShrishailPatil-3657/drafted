"use client"

import { useMemo, useState } from "react"
import {
  CalendarClock,
  Check,
  Copy,
  ExternalLink,
  Loader2,
  MoreHorizontal,
  Pencil,
  Send,
  Sparkles,
  Trash2,
  X,
} from "lucide-react"
import {
  deletePost,
  publishPost,
  reworkPost,
  saveDraft,
  schedulePost,
} from "@/actions/posts"
import { ANGLES, angleLabel } from "@/lib/create/angles"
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

const STATUS_BADGE: Record<string, string> = {
  draft: "bg-muted text-muted-foreground",
  review: "bg-primary/10 text-primary",
  scheduled: "bg-foreground/10 text-foreground",
  published: "bg-signal/15 text-signal",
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
  const [when, setWhen] = useState(toLocalInput(post.scheduled_for))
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

  async function confirmSchedule() {
    if (!when) return
    await run("schedule", async () => {
      const res = await schedulePost({
        id: post.id,
        content: post.content,
        scheduledFor: new Date(when).toISOString(),
      })
      if (res.success) {
        onPatch({ status: "scheduled", scheduled_for: new Date(when).toISOString() })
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
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-border bg-background p-3">
          <input
            type="datetime-local"
            value={when}
            onChange={(e) => setWhen(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-1.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
          />
          <PillBtn onClick={confirmSchedule} disabled={!when || busy === "schedule"} primary>
            {busy === "schedule" ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5" />}
            Confirm
          </PillBtn>
          <PillBtn onClick={() => setMode("idle")}>
            <X className="size-3.5" /> Cancel
          </PillBtn>
        </div>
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

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime()
  const m = Math.floor(diff / 60000)
  if (m < 1) return "just now"
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  return `${Math.floor(h / 24)}d ago`
}

function formatScheduled(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("en-US", {
    weekday: "short",
    hour: "numeric",
    minute: "2-digit",
  })
}

/** ISO timestamp -> value for <input type="datetime-local"> in local time. */
function toLocalInput(iso: string | null): string {
  if (!iso) return ""
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}
