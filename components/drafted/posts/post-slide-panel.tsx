"use client"

import { useState } from "react"
import {
  CalendarClock,
  Check,
  Copy,
  ExternalLink,
  Loader2,
  Send,
  X,
} from "lucide-react"
import {
  deletePost,
  movePostToDraft,
  publishPost,
  recordDislike,
  saveDraft,
  schedulePost,
  type PostMention,
} from "@/actions/posts"
import { angleLabel } from "@/lib/create/angles"
import { SchedulePicker } from "@/components/drafted/create/schedule-picker"
import { PostSuccessScreen, type SuccessState } from "@/components/drafted/posts/post-success-screen"
import { PostEditor } from "@/components/drafted/posts/post-editor"
import { usePostEditor, type PostEditorMedia } from "@/hooks/use-post-editor"
import { useAnalytics } from "@/hooks/use-analytics"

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

type Mode = "idle" | "rating" | "scheduling" | "rejecting"
type RatingContext = "approve" | "publish"

const REJECTION_REASONS = [
  "Didn't sound like me",
  "Too generic",
  "Too long",
  "Too polished",
  "Wrong lesson",
  "Missed the point",
  "Other",
] as const

type UserProfile = {
  name: string
  avatarUrl: string | null
  headline: string
}

export function PostSlidePanel({
  post,
  linkedinConnected,
  userProfile,
  onClose,
  onPatch,
  onRemove,
}: {
  post: PostRow
  linkedinConnected: boolean
  userProfile?: UserProfile
  onClose: () => void
  onPatch: (fields: Partial<PostRow>) => void
  onRemove: () => void
}) {
  const [mode, setMode] = useState<Mode>("idle")
  const [ratingCtx, setRatingCtx] = useState<RatingContext>("approve")
  const [pendingRating, setPendingRating] = useState<number | null>(null)
  const [pendingFeedbackText, setPendingFeedbackText] = useState("")
  const [rejectReason, setRejectReason] = useState<string | undefined>(undefined)
  const [rejectOtherText, setRejectOtherText] = useState("")
  const [rejectRating, setRejectRating] = useState<number | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [successState, setSuccessState] = useState<SuccessState | null>(null)
  const { capture } = useAnalytics()

  const initialMedia: PostEditorMedia = post.media_url
    ? { url: post.media_url, type: post.media_type === "video" ? "video" : "image" }
    : null

  const editor = usePostEditor({
    postId: post.id,
    initialContent: post.content,
    initialMedia,
    initialMentions: post.mentions,
    initialScore: post.recognition_score,
    angle: post.angle,
    sourceIdea: post.source_idea,
    persist: true,
    onRefined: (content) => onPatch({ content }),
    onMediaChange: (m) => onPatch({ media_url: m?.url ?? null, media_type: m?.type ?? null }),
    onMentionsChange: (m) => onPatch({ mentions: m }),
    onImageUploaded: (file_type) => capture({ event: "post_image_uploaded", file_type }),
    onImageRemoved: () => capture({ event: "post_image_removed" }),
    onMentionAdded: (entity_type) => capture({ event: "post_mention_added", entity_type }),
  })
  const content = editor.content

  async function run<T>(key: string, fn: () => Promise<T>) {
    setBusy(key)
    setError(null)
    try {
      return await fn()
    } finally {
      setBusy(null)
    }
  }

  async function saveEdit() {
    await run("save", async () => {
      const res = await saveDraft({ id: post.id, content })
      if (res.success) onPatch({ content })
      else setError(res.error)
    })
  }

  async function approveAndSchedule(iso: string) {
    await run("schedule", async () => {
      const res = await schedulePost({
        id: post.id,
        content,
        scheduledFor: iso,
        rating: pendingRating ?? undefined,
        feedbackText: pendingFeedbackText.trim() || undefined,
      })
      if (res.success) {
        onPatch({ status: "scheduled", scheduled_for: iso })
        setMode("idle")
        setPendingRating(null)
        setPendingFeedbackText("")
        setSuccessState({ type: "scheduled", scheduledFor: iso })
      } else setError(res.error)
    })
  }

  async function publishNow() {
    await run("publish", async () => {
      const res = await publishPost({
        id: post.id,
        content,
        rating: pendingRating ?? undefined,
        feedbackText: pendingFeedbackText.trim() || undefined,
      })
      if (res.success) {
        onPatch({ status: "published", published_at: new Date().toISOString() })
        setPendingRating(null)
        setPendingFeedbackText("")
        setSuccessState({ type: "published", urn: post.linkedin_post_urn })
      } else setError(res.error)
    })
  }

  async function reject() {
    await run("reject", async () => {
      const reason =
        rejectReason === "Other" && rejectOtherText.trim() ? rejectOtherText.trim() : rejectReason
      await recordDislike({
        variationText: content,
        angle: post.angle ?? undefined,
        idea: post.source_idea ?? undefined,
        reason,
        rating: rejectRating ?? undefined,
      })
      const res = await deletePost({ id: post.id })
      if (res.success) onRemove()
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
      await navigator.clipboard.writeText(content)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1500)
    } catch {
      setError("Could not copy.")
    }
  }

  const isPublished = post.status === "published"
  const isNeedsReview = post.status === "review"
  const isScheduled = post.status === "scheduled"

  if (successState) {
    return (
      <div className="flex h-full flex-col overflow-hidden">
        <PostSuccessScreen
          state={successState}
          postContent={content}
          onClose={() => {
            setSuccessState(null)
            onClose()
          }}
        />
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col overflow-hidden">
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between border-b border-border px-5 py-3.5">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-foreground">Edit post</span>
          <span className="rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-medium capitalize text-muted-foreground">
            {post.status === "review" ? "Needs Review" : post.status}
          </span>
          {post.angle && (
            <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium text-primary">
              {angleLabel(post.angle)}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="grid size-7 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          aria-label="Close panel"
        >
          <X className="size-4" />
        </button>
      </div>

      {/* Scrollable body — shared editor + surface-specific action modes */}
      <div className="@container/main flex-1 overflow-y-auto px-5 py-4">
        <PostEditor
          editor={editor}
          author={{
            name: userProfile?.name ?? "You",
            headline: userProfile?.headline ?? "Founder",
            avatarUrl: userProfile?.avatarUrl,
          }}
          linkedinConnected={linkedinConnected}
          readOnly={isPublished}
        />

        {/* Rating step (before scheduling or publish now) */}
        {mode === "rating" && (
          <div className="mt-3 rounded-xl border border-border bg-card/60 p-4 space-y-3">
            <p className="text-xs font-medium text-foreground/70">How much do you like this post?</p>
            <div className="flex flex-wrap gap-1.5">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setPendingRating(pendingRating === n ? null : n)}
                  className={`size-8 rounded-lg text-xs font-semibold transition-colors ${
                    pendingRating === n
                      ? "bg-foreground text-background"
                      : "border border-border text-foreground/60 hover:border-foreground/40 hover:text-foreground"
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={pendingFeedbackText}
              onChange={(e) => setPendingFeedbackText(e.target.value)}
              placeholder="What works about it? (optional)"
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring/40 placeholder:text-muted-foreground/40"
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (ratingCtx === "publish") {
                    void publishNow()
                    setMode("idle")
                  } else {
                    setMode("scheduling")
                  }
                }}
                disabled={busy === "publish" || busy === "schedule"}
                className="inline-flex items-center gap-1.5 rounded-full bg-foreground px-4 py-1.5 text-xs font-semibold text-background transition-transform active:scale-95 disabled:opacity-50"
              >
                {busy === "publish" || busy === "schedule" ? <Loader2 className="size-3 animate-spin" /> : null}
                {ratingCtx === "publish" ? "Publish now" : "Continue →"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setPendingRating(null)
                  setPendingFeedbackText("")
                  if (ratingCtx === "publish") {
                    void publishNow()
                    setMode("idle")
                  } else {
                    setMode("scheduling")
                  }
                }}
                className="text-xs text-muted-foreground/60 hover:text-muted-foreground"
              >
                Skip
              </button>
            </div>
          </div>
        )}

        {/* Scheduling picker */}
        {mode === "scheduling" && (
          <div className="mt-3">
            <SchedulePicker
              initial={post.scheduled_for ? new Date(post.scheduled_for) : undefined}
              onConfirm={(iso) => approveAndSchedule(iso)}
              onCancel={() => setMode("idle")}
              busy={busy === "schedule"}
            />
          </div>
        )}

        {/* Rejection reasons */}
        {mode === "rejecting" && (
          <div className="mt-3 rounded-xl border border-border bg-card/60 p-4 space-y-3">
            <div>
              <p className="mb-2 text-xs font-medium text-foreground/70">What was wrong with this post?</p>
              <div className="flex flex-wrap gap-1.5">
                {REJECTION_REASONS.map((reason) => (
                  <button
                    key={reason}
                    type="button"
                    onClick={() => setRejectReason(rejectReason === reason ? undefined : reason)}
                    className={`rounded-full border px-2.5 py-1 text-xs transition-colors ${
                      rejectReason === reason
                        ? "border-destructive/60 bg-destructive/10 text-foreground"
                        : "border-border text-foreground/70 hover:border-destructive/40 hover:text-foreground"
                    }`}
                  >
                    {reason}
                  </button>
                ))}
              </div>
              {rejectReason === "Other" && (
                <textarea
                  value={rejectOtherText}
                  onChange={(e) => setRejectOtherText(e.target.value)}
                  rows={2}
                  autoFocus
                  placeholder="What was wrong with it?"
                  className="mt-2 w-full resize-none rounded-lg border border-border bg-background px-3 py-2 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring/40 placeholder:text-muted-foreground/40"
                />
              )}
            </div>
            <div>
              <p className="mb-2 text-xs font-medium text-foreground/70">
                How close did it get? <span className="text-muted-foreground/50 font-normal">(optional)</span>
              </p>
              <div className="flex flex-wrap gap-1.5">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRejectRating(rejectRating === n ? null : n)}
                    className={`size-8 rounded-lg text-xs font-semibold transition-colors ${
                      rejectRating === n
                        ? "bg-foreground text-background"
                        : "border border-border text-foreground/60 hover:border-foreground/40 hover:text-foreground"
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={busy === "reject"}
                onClick={() => reject()}
                className="inline-flex items-center gap-1.5 rounded-full border border-destructive/40 px-4 py-1.5 text-xs font-semibold text-destructive transition-colors hover:bg-destructive/10 disabled:opacity-50"
              >
                {busy === "reject" ? <Loader2 className="size-3 animate-spin" /> : null}
                Reject post
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("idle")
                  setRejectReason(undefined)
                  setRejectOtherText("")
                  setRejectRating(null)
                }}
                className="text-xs text-muted-foreground/50 hover:text-muted-foreground"
              >
                Never mind
              </button>
            </div>
          </div>
        )}

        {(error || editor.error) && <p className="mt-3 text-xs text-destructive">{error ?? editor.error}</p>}
      </div>

      {/* Sticky footer */}
      <div className="shrink-0 border-t border-border bg-background px-5 py-4 space-y-2.5">
        {/* Save unsaved content indicator */}
        {content !== post.content && !isPublished && (
          <div className="flex items-center justify-between rounded-lg bg-muted/60 px-3 py-2">
            <span className="text-xs text-muted-foreground">Unsaved changes</span>
            <button
              type="button"
              onClick={saveEdit}
              disabled={busy === "save"}
              className="inline-flex items-center gap-1.5 rounded-full bg-foreground px-3 py-1 text-xs font-semibold text-background transition-transform active:scale-95 disabled:opacity-50"
            >
              {busy === "save" ? <Loader2 className="size-3 animate-spin" /> : <Check className="size-3" />}
              Save
            </button>
          </div>
        )}

        {/* Primary CTA */}
        {!isPublished && mode !== "rating" && mode !== "scheduling" && mode !== "rejecting" && (
          <>
            {linkedinConnected ? (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setRatingCtx("approve")
                    setMode(isScheduled ? "scheduling" : "rating")
                  }}
                  disabled={busy === "schedule"}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-foreground py-2.5 text-sm font-semibold text-background transition-transform active:scale-[0.98] disabled:opacity-50"
                >
                  <CalendarClock className="size-4" />
                  {isNeedsReview ? "Approve & schedule" : isScheduled ? "Reschedule" : "Schedule"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRatingCtx("publish")
                    setMode("rating")
                  }}
                  disabled={busy === "publish"}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-foreground py-2.5 text-sm font-semibold text-background transition-transform active:scale-[0.98] disabled:opacity-50"
                >
                  {busy === "publish" ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
                  Post now
                </button>
              </div>
            ) : (
              <div className="rounded-xl border border-border bg-muted/40 px-4 py-3 space-y-2">
                <p className="text-xs font-medium text-foreground/80">Connect LinkedIn to schedule or publish posts.</p>
                <a
                  href="/api/linkedin/connect"
                  className="inline-flex items-center gap-1.5 rounded-full bg-foreground px-4 py-1.5 text-xs font-semibold text-background transition-transform active:scale-95"
                >
                  <ExternalLink className="size-3.5" />
                  Connect LinkedIn
                </a>
              </div>
            )}
          </>
        )}

        {/* Secondary actions */}
        {!isPublished && mode === "idle" && (
          <div className="flex flex-wrap gap-2">
            <PillBtn onClick={copyText}>
              <Copy className="size-3.5" />
              {copied ? "Copied" : "Copy"}
            </PillBtn>

            {isNeedsReview && (
              <PillBtn
                onClick={async () => {
                  await run("draft", async () => {
                    const res = await movePostToDraft({ id: post.id })
                    if (res.success) onPatch({ status: "draft" })
                    else setError(res.error)
                  })
                }}
                disabled={busy === "draft"}
              >
                {busy === "draft" ? <Loader2 className="size-3.5 animate-spin" /> : null}
                Save as draft
              </PillBtn>
            )}

            {isNeedsReview ? (
              <PillBtn onClick={() => setMode("rejecting")} className="ml-auto text-muted-foreground">
                <X className="size-3.5" /> Reject
              </PillBtn>
            ) : (
              <PillBtn onClick={doDelete} disabled={busy === "delete"} className="ml-auto text-muted-foreground">
                {busy === "delete" ? <Loader2 className="size-3.5 animate-spin" /> : <X className="size-3.5" />}
                Delete
              </PillBtn>
            )}
          </div>
        )}

        {/* Published state */}
        {isPublished && (
          <div className="flex flex-wrap gap-2">
            <PillBtn onClick={copyText}>
              <Copy className="size-3.5" />
              {copied ? "Copied" : "Copy text"}
            </PillBtn>
            {post.linkedin_post_urn && (
              <PillBtn
                onClick={() =>
                  window.open(`https://www.linkedin.com/feed/update/${post.linkedin_post_urn}`, "_blank", "noopener")
                }
              >
                <ExternalLink className="size-3.5" /> View on LinkedIn
              </PillBtn>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

function PillBtn({
  children,
  onClick,
  disabled,
  primary,
  title,
  className = "",
}: {
  children: React.ReactNode
  onClick: () => void
  disabled?: boolean
  primary?: boolean
  title?: string
  className?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-50 ${
        primary ? "bg-foreground text-background active:scale-95" : "border border-border text-foreground/80 hover:text-foreground"
      } ${className}`}
    >
      {children}
    </button>
  )
}
