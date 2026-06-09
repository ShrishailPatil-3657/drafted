"use client"

import { useState } from "react"
import {
  CalendarClock,
  Check,
  ExternalLink,
  Loader2,
  RefreshCw,
  Send,
  Trash2,
  X,
} from "lucide-react"
import { angleLabel } from "@/lib/create/angles"
import { STATUS_BADGE, formatScheduled } from "@/lib/posts/format"
import { SchedulePickerBody } from "@/components/drafted/create/schedule-picker"
import type { BoardHandlers, CalPost } from "./types"

export function PostPopover({
  post,
  linkedinConnected,
  handlers,
  onClose,
}: {
  post: CalPost
  linkedinConnected: boolean
  handlers: BoardHandlers
  onClose: () => void
}) {
  const [mode, setMode] = useState<"idle" | "rescheduling">("idle")
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const onCalendar = post.status === "scheduled" || post.status === "failed" || post.status === "publishing"

  async function run(key: string, fn: () => Promise<string | null>, close = true) {
    setBusy(key)
    setError(null)
    const err = await fn()
    setBusy(null)
    if (err) setError(err)
    else if (close) onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal>
      <div className="absolute inset-0 bg-black/40" onClick={onClose} aria-hidden />
      <div className="relative z-10 w-full max-w-sm rounded-t-2xl border border-border bg-popover p-4 shadow-xl sm:rounded-2xl">

        {mode === "rescheduling" ? (
          /* ── Reschedule view ── */
          <SchedulePickerBody
            initial={post.scheduled_for ? new Date(post.scheduled_for) : undefined}
            onConfirm={(iso) =>
              run("reschedule", () => handlers.onReschedule(post.id, iso))
            }
            onCancel={() => setMode("idle")}
            busy={busy === "reschedule"}
            backLabel="Back to post"
          />
        ) : (
          /* ── Default post view ── */
          <>
            <div className="mb-3 flex items-center gap-2">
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
              {post.scheduled_for && (
                <span className="text-[11px] text-muted-foreground">{formatScheduled(post.scheduled_for)}</span>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="ml-auto grid size-7 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            </div>

            <p className="max-h-40 overflow-y-auto whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">
              {post.content}
            </p>

            {post.status === "failed" && post.publish_error && (
              <p className="mt-3 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {post.publish_error}
              </p>
            )}

            {error && <p className="mt-2 text-xs text-destructive">{error}</p>}

            <div className="mt-4 flex flex-wrap gap-1.5 border-t border-border/60 pt-3">
              {linkedinConnected ? (
                <>
                  {post.status === "failed" && (
                    <Action onClick={() => run("retry", () => handlers.onRetry(post.id))} busy={busy === "retry"} primary>
                      <RefreshCw className="size-3.5" /> Retry now
                    </Action>
                  )}
                  {onCalendar && (
                    <Action onClick={() => setMode("rescheduling")}>
                      <CalendarClock className="size-3.5" /> Reschedule
                    </Action>
                  )}
                  {post.status !== "published" && (
                    <Action onClick={() => run("publish", () => handlers.onPublishNow(post.id))} busy={busy === "publish"}>
                      <Send className="size-3.5" /> Publish now
                    </Action>
                  )}
                  {post.status === "published" && post.linkedin_post_urn && (
                    <Action
                      onClick={() =>
                        window.open(`https://www.linkedin.com/feed/update/${post.linkedin_post_urn}`, "_blank", "noopener")
                      }
                    >
                      <ExternalLink className="size-3.5" /> View
                    </Action>
                  )}
                  {onCalendar && (
                    <Action onClick={() => run("unschedule", () => handlers.onUnschedule(post.id))} busy={busy === "unschedule"}>
                      <X className="size-3.5" /> Unschedule
                    </Action>
                  )}
                </>
              ) : (
                <a
                  href="/api/linkedin/connect"
                  className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-medium text-foreground/80 transition-colors hover:text-foreground"
                >
                  <ExternalLink className="size-3.5" /> Connect LinkedIn to manage this post
                </a>
              )}
              <Action onClick={() => run("delete", () => handlers.onDelete(post.id))} busy={busy === "delete"} destructive>
                <Trash2 className="size-3.5" /> Delete
              </Action>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

function Action({
  children,
  onClick,
  busy,
  primary,
  destructive,
}: {
  children: React.ReactNode
  onClick: () => void
  busy?: boolean
  primary?: boolean
  destructive?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      className={[
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-50",
        primary
          ? "bg-foreground text-background active:scale-95"
          : destructive
            ? "border border-destructive/30 text-destructive hover:bg-destructive/10"
            : "border border-border text-foreground/80 hover:text-foreground",
      ].join(" ")}
    >
      {busy ? <Loader2 className="size-3.5 animate-spin" /> : children}
    </button>
  )
}
