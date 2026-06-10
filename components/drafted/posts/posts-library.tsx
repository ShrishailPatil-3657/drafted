"use client"

import { useMemo, useState } from "react"
import { Plus } from "lucide-react"
import { PostSlidePanel } from "@/components/drafted/posts/post-slide-panel"
import { NewPostModal } from "@/components/drafted/posts/new-post-modal"
import { angleLabel } from "@/lib/create/angles"
import { STATUS_BADGE, timeAgo, formatScheduled } from "@/lib/posts/format"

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
  created_at: string
  updated_at: string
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

export function PostsLibrary({
  posts,
  linkedinConnected,
  initialTab = "all",
  userProfile,
}: {
  posts: PostRow[]
  linkedinConnected: boolean
  initialTab?: string
  userProfile?: UserProfile
}) {
  const safeInitialTab = (TABS.find((t) => t.key === initialTab)?.key ?? "all") as TabKey
  const [list, setList] = useState<PostRow[]>(posts)
  const [tab, setTab] = useState<TabKey>(safeInitialTab)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)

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

  const selectedPost = list.find((p) => p.id === selectedId) ?? null

  function patch(id: string, fields: Partial<PostRow>) {
    setList((prev) => prev.map((p) => (p.id === id ? { ...p, ...fields } : p)))
  }

  function remove(id: string) {
    setList((prev) => prev.filter((p) => p.id !== id))
    if (selectedId === id) setSelectedId(null)
  }

  return (
    <>
      {showModal && <NewPostModal onClose={() => setShowModal(false)} />}

      <div className={`flex gap-6 ${selectedPost ? "items-start" : ""}`}>
        {/* Post list */}
        <div className={`${selectedPost ? "hidden md:block md:w-80 lg:w-96 shrink-0" : "w-full"}`}>
          {/* Tab bar */}
          <div className="mb-5 flex flex-wrap gap-1.5">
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

          {/* Post cards */}
          {visible.length === 0 ? (
            <div className="rounded-2xl border border-border bg-card/40 p-6 text-center">
              <p className="text-sm text-muted-foreground">Nothing here yet.</p>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {visible.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  isSelected={selectedId === post.id}
                  onClick={() => setSelectedId(post.id === selectedId ? null : post.id)}
                />
              ))}
            </div>
          )}
        </div>

        {/* Slide panel — fills available space on desktop; full screen on mobile */}
        {selectedPost && (
          <div className={`
            ${selectedPost
              ? "fixed inset-0 z-40 md:static md:inset-auto md:flex-1 md:rounded-2xl md:border md:border-border md:bg-background"
              : "hidden"}
            flex flex-col bg-background overflow-hidden
          `}>
            <PostSlidePanel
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
  onClick,
}: {
  post: PostRow
  isSelected: boolean
  onClick: () => void
}) {
  const dateLabel =
    post.status === "scheduled" && post.scheduled_for
      ? `Scheduled ${formatScheduled(post.scheduled_for)}`
      : post.status === "failed"
        ? "Publish failed"
        : post.status === "published" && post.published_at
          ? `Published ${timeAgo(post.published_at)}`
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
