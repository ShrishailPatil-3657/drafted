"use client"

import { useState } from "react"
import { AlertTriangle } from "lucide-react"
import { STATUS_BADGE, formatTime } from "@/lib/posts/format"
import { PostPopover } from "./post-popover"
import type { BoardHandlers, CalPost } from "./types"

export function PostChip({
  post,
  linkedinConnected,
  handlers,
}: {
  post: CalPost
  linkedinConnected: boolean
  handlers: BoardHandlers
}) {
  const [open, setOpen] = useState(false)
  const draggable = post.status === "scheduled" || post.status === "failed"
  const when = post.scheduled_for ?? post.published_at

  return (
    <div className="relative">
      <button
        type="button"
        draggable={draggable}
        onDragStart={() => handlers.setDragId(post.id)}
        onDragEnd={() => handlers.setDragId(null)}
        onClick={() => setOpen((v) => !v)}
        className={[
          "flex w-full items-center gap-1 rounded-md px-1.5 py-1 text-left text-[11px] leading-tight transition-colors",
          STATUS_BADGE[post.status] ?? "bg-muted text-muted-foreground",
          draggable ? "cursor-grab active:cursor-grabbing" : "cursor-pointer",
        ].join(" ")}
      >
        {post.status === "failed" && <AlertTriangle className="size-3 shrink-0" />}
        {when && <span className="shrink-0 tabular-nums opacity-70">{formatTime(when)}</span>}
        <span className="truncate font-medium">
          {post.content.replace(/\s+/g, " ").trim() || "Untitled"}
        </span>
      </button>

      {open && (
        <PostPopover
          post={post}
          linkedinConnected={linkedinConnected}
          handlers={handlers}
          onClose={() => setOpen(false)}
        />
      )}
    </div>
  )
}
