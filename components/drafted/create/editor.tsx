"use client"

import * as React from "react"
import { Calendar, Check } from "lucide-react"
import { SchedulePicker } from "./schedule-picker"
import { PostEditor } from "@/components/drafted/posts/post-editor"
import type { UsePostEditor } from "@/hooks/use-post-editor"

const LINKEDIN_LIMIT = 3000

export type EditorMedia = { url: string; type: "image" | "video" } | null

/**
 * Create-flow editor stage. Thin shell around the shared `PostEditor` plus the
 * create flow's action bar (autosave indicator, Save draft / Schedule / Publish).
 */
export function Editor({
  editor,
  variations,
  activeVariation,
  onSelectVariation,
  author,
  linkedinConnected,
  autosave,
  onSaveDraft,
  onSchedule,
  onPublish,
  publishing,
  scheduling,
}: {
  editor: UsePostEditor
  variations: string[]
  activeVariation: number
  onSelectVariation: (i: number) => void
  author: { name: string; headline: string; avatarUrl?: string | null }
  linkedinConnected: boolean
  autosave: "idle" | "saving" | "saved"
  onSaveDraft: () => void
  onSchedule: (whenIso: string) => void
  onPublish: () => void
  publishing: boolean
  scheduling: boolean
}) {
  const [showSchedule, setShowSchedule] = React.useState(false)
  const content = editor.content
  const over = content.length > LINKEDIN_LIMIT

  return (
    <section className="@container/main rounded-2xl border border-border/70 bg-card/40 p-4 sm:p-5">
      <PostEditor
        editor={editor}
        author={author}
        linkedinConnected={linkedinConnected}
        variations={{ items: variations, active: activeVariation, onSelect: onSelectVariation }}
      />

      {/* action bar */}
      <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-border/50 pt-4">
        <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground/60">
          {autosave === "saving" ? (
            "Saving…"
          ) : autosave === "saved" ? (
            <>
              <Check className="size-3.5 text-signal" /> Saved as draft
            </>
          ) : (
            "Auto-saves as you write"
          )}
        </span>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <button
            onClick={onSaveDraft}
            className="rounded-full border border-border px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            Save draft
          </button>
          <button
            onClick={() => setShowSchedule((s) => !s)}
            className="inline-flex items-center gap-1.5 rounded-full border border-foreground/20 px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted"
          >
            <Calendar className="size-3.5" /> Schedule
          </button>
          {linkedinConnected ? (
            <button
              onClick={onPublish}
              disabled={publishing || over || !content.trim()}
              className="inline-flex items-center gap-2 rounded-full bg-foreground px-4 py-2 text-sm font-semibold text-background transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98] disabled:opacity-40"
            >
              {publishing ? "Publishing…" : "Publish now"}
            </button>
          ) : (
            <a
              href="/api/linkedin/connect"
              className="inline-flex items-center gap-2 rounded-full bg-foreground px-4 py-2 text-sm font-semibold text-background transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]"
            >
              Connect to publish
            </a>
          )}
        </div>
      </div>

      {showSchedule && (
        <SchedulePicker
          onConfirm={(iso) => {
            onSchedule(iso)
            setShowSchedule(false)
          }}
          onCancel={() => setShowSchedule(false)}
          busy={scheduling}
        />
      )}
    </section>
  )
}
