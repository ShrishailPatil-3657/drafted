"use client"

import { useMemo, useState } from "react"
import { PostSlidePanel } from "@/components/drafted/posts/post-slide-panel"
import { NewPostModal } from "@/components/drafted/posts/new-post-modal"
import { angleLabel } from "@/lib/create/angles"
import { STATUS_BADGE, timeAgo, formatScheduled } from "@/lib/posts/format"
import { MessageSquareIcon } from "lucide-react"
import type { PostMention } from "@/actions/posts"

type PostRow = {
  id: string
  content: string
  status: string
  angle: string | null
  source_idea: string | null
  capture_id: string | null
  scheduled_for: string | null
  published_at: string | null
  linkedin_post_urn: string | null
  media_url: string | null
  media_type: string | null
  mentions: PostMention[] | null
  created_at: string
  updated_at: string
  recognition_score: number | null
}

type CaptureRow = {
  id: string
  raw_text: string
  created_at: string
}

const TABS = [
  { key: "needs-review", label: "Needs Review", status: "review" },
  { key: "drafts", label: "Drafts", status: "draft" },
  { key: "scheduled", label: "Scheduled", status: "scheduled" },
  { key: "published", label: "Published", status: "published" },
  { key: "all", label: "All", status: null },
] as const

type TabKey = (typeof TABS)[number]["key"]

type UserProfile = {
  name: string
  avatarUrl: string | null
  headline: string
}

/** Format a date as "Jun 11" or "Jun 11, 2024" if not current year. */
function formatDate(dateStr: string): string {
  const d = new Date(dateStr)
  const now = new Date()
  const opts: Intl.DateTimeFormatOptions =
    d.getFullYear() === now.getFullYear()
      ? { month: "short", day: "numeric" }
      : { month: "short", day: "numeric", year: "numeric" }
  return d.toLocaleDateString("en-US", opts)
}

/** Format a timestamp as "Jun 11, 9:00 AM". */
function formatTimestamp(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  })
}

export function PostsLibrary({
  posts,
  captures = [],
  linkedinConnected,
  initialTab = "all",
  userProfile,
}: {
  posts: PostRow[]
  captures?: CaptureRow[]
  linkedinConnected: boolean
  initialTab?: string
  userProfile?: UserProfile
}) {
  const safeInitialTab = (TABS.find((t) => t.key === initialTab)?.key ?? "all") as TabKey
  const [list, setList] = useState<PostRow[]>(posts)
  const [tab, setTab] = useState<TabKey>(safeInitialTab)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)

  // Build a lookup map for captures
  const captureMap = useMemo(() => {
    const m = new Map<string, CaptureRow>()
    for (const c of captures) m.set(c.id, c)
    return m
  }, [captures])

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: list.length }
    for (const p of list) c[p.status] = (c[p.status] ?? 0) + 1
    return c
  }, [list])

  function tabCount(t: (typeof TABS)[number]) {
    return t.status ? (counts[t.status] ?? 0) : (counts["all"] ?? 0)
  }

  const visible = useMemo(() => {
    const t = TABS.find((x) => x.key === tab)
    if (!t || !t.status) return list
    return list.filter((p) => p.status === t.status)
  }, [list, tab])

  // Group posts by capture. Posts without a capture form a separate "manual" group.
  const groups = useMemo(() => {
    const captureGroups = new Map<string, PostRow[]>()
    const manual: PostRow[] = []

    for (const p of visible) {
      if (p.capture_id) {
        const arr = captureGroups.get(p.capture_id) ?? []
        arr.push(p)
        captureGroups.set(p.capture_id, arr)
      } else {
        manual.push(p)
      }
    }

    // Sort captures by the most recent post in each group (newest first)
    const captureEntries = Array.from(captureGroups.entries()).sort((a, b) => {
      const aDate = Math.max(...a[1].map((p) => new Date(p.created_at).getTime()))
      const bDate = Math.max(...b[1].map((p) => new Date(p.created_at).getTime()))
      return bDate - aDate
    })

    return { captureEntries, manual }
  }, [visible])

  const selectedPost = list.find((p) => p.id === selectedId) ?? null

  function patch(id: string, fields: Partial<PostRow>) {
    setList((prev) => prev.map((p) => (p.id === id ? { ...p, ...fields } : p)))
  }

  function remove(id: string) {
    setList((prev) => prev.filter((p) => p.id !== id))
    if (selectedId === id) setSelectedId(null)
  }

  const hasCaptureGroups = groups.captureEntries.length > 0
  const hasManual = groups.manual.length > 0
  const showGroupHeaders = hasCaptureGroups && (hasCaptureGroups || hasManual)

  return (
    <>
      {showModal && <NewPostModal onClose={() => setShowModal(false)} />}

      <div className={`flex gap-6 ${selectedPost ? "items-start" : ""}`}>
        {/* Post list */}
        <div className={`${selectedPost ? "hidden md:flex md:flex-col md:w-80 lg:w-96 shrink-0 md:max-h-[calc(100vh-10rem)] md:overflow-y-auto scrollbar-hide [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]" : "w-full"}`}>
          {/* Tab bar */}
          <div className="mb-5 flex flex-wrap gap-1.5 sticky top-0 bg-background/95 backdrop-blur-sm pb-2 z-10">
            {TABS.map((t) => {
              const active = tab === t.key
              const n = tabCount(t)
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

          {/* Post list — grouped by capture */}
          {visible.length === 0 ? (
            <div className="rounded-2xl border border-border bg-card/40 p-6 text-center">
              <p className="text-sm text-muted-foreground">Nothing here yet.</p>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {/* Capture-linked groups */}
              {groups.captureEntries.map(([captureId, capturePosts]) => {
                const capture = captureMap.get(captureId)
                const showTimestamps = capturePosts.length > 1
                return (
                  <div key={captureId}>
                    {showGroupHeaders && capture && (
                      <div className="mb-2 flex items-start gap-2 px-1">
                        <MessageSquareIcon className="mt-0.5 size-3.5 shrink-0 text-muted-foreground/50" />
                        <div className="min-w-0">
                          <p className="truncate text-xs text-muted-foreground/70 leading-relaxed">
                            {capture.raw_text.length > 100
                              ? `${capture.raw_text.slice(0, 100).trim()}…`
                              : capture.raw_text}
                          </p>
                          <p className="mt-0.5 text-[10px] text-muted-foreground/40">
                            {formatDate(capture.created_at)} · {capturePosts.length} post{capturePosts.length !== 1 ? "s" : ""}
                          </p>
                        </div>
                      </div>
                    )}
                    <div className="flex flex-col gap-2">
                      {capturePosts.map((post) => (
                        <PostCard
                          key={post.id}
                          post={post}
                          isSelected={selectedId === post.id}
                          showTimestamp={showTimestamps}
                          onClick={() => setSelectedId(post.id === selectedId ? null : post.id)}
                        />
                      ))}
                    </div>
                  </div>
                )
              })}

              {/* Manual posts (no capture) */}
              {hasManual && (
                <div>
                  {showGroupHeaders && hasCaptureGroups && (
                    <div className="mb-2 px-1">
                      <p className="text-[10px] font-medium uppercase tracking-widest text-muted-foreground/40">
                        Other posts
                      </p>
                    </div>
                  )}
                  <div className="flex flex-col gap-2">
                    {groups.manual.map((post) => (
                      <PostCard
                        key={post.id}
                        post={post}
                        isSelected={selectedId === post.id}
                        showTimestamp={false}
                        onClick={() => setSelectedId(post.id === selectedId ? null : post.id)}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Slide panel — fills available space on desktop; full screen on mobile */}
        {selectedPost && (
          <div className={`
            ${selectedPost
              ? "fixed inset-0 z-40 md:sticky md:top-8 md:inset-auto md:flex-1 md:rounded-2xl md:border md:border-border md:bg-background md:max-h-[calc(100vh-6rem)] md:overflow-y-auto"
              : "hidden"}
            flex flex-col bg-background overflow-hidden
          `}>
            <PostSlidePanel
              key={selectedPost.id}
              post={selectedPost}
              linkedinConnected={linkedinConnected}
              userProfile={userProfile}
              onClose={() => setSelectedId(null)}
              onPatch={(fields) => patch(selectedPost.id, fields)}
              onRemove={() => remove(selectedPost.id)}
            />
          </div>
        )}
      </div>
    </>
  )
}

function PostCard({
  post,
  isSelected,
  showTimestamp,
  onClick,
}: {
  post: PostRow
  isSelected: boolean
  showTimestamp: boolean
  onClick: () => void
}) {
  const dateLabel =
    post.status === "scheduled" && post.scheduled_for
      ? `Scheduled ${formatScheduled(post.scheduled_for)}`
      : post.status === "failed"
        ? "Publish failed"
        : post.status === "published" && post.published_at
          ? `Published ${timeAgo(post.published_at)}`
          : showTimestamp
            ? formatTimestamp(post.created_at)
            : timeAgo(post.created_at)

  const statusLabel = post.status === "review" ? "Needs Review" : post.status

  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full rounded-2xl border p-4 text-left transition-colors ${
        isSelected
          ? "border-foreground/30 bg-foreground/5"
          : "border-border bg-card/40 hover:border-border/80 hover:bg-card/60"
      }`}
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <span
            className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize ${
              STATUS_BADGE[post.status] ?? "bg-muted text-muted-foreground"
            }`}
          >
            {statusLabel}
          </span>
          {post.angle && (
            <span className="truncate rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium text-primary">
              {angleLabel(post.angle)}
            </span>
          )}
        </div>
        <span className="shrink-0 text-[11px] text-muted-foreground">{dateLabel}</span>
      </div>
      <p className="line-clamp-2 min-h-11.5 text-sm leading-relaxed text-foreground/80">
        {post.content}
      </p>
    </button>
  )
}
