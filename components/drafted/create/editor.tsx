"use client"

import * as React from "react"
import { Calendar, Check, ImagePlus, Mic, Scissors, Sparkles, Square, X } from "lucide-react"
import { LinkedInPreview } from "./linkedin-preview"
import { TagPanel, type TagCandidate } from "./tag-panel"
import { useVoiceCapture } from "./use-voice-capture"
import { SchedulePicker } from "./schedule-picker"
import type { PostMention } from "@/actions/posts"

const LINKEDIN_LIMIT = 3000

export type EditorMedia = { url: string; type: "image" | "video" } | null

export function Editor({
  content,
  setContent,
  variations,
  activeVariation,
  onSelectVariation,
  author,
  media,
  onAddImage,
  onRemoveMedia,
  uploadingMedia,
  mentions,
  detectedNames,
  onSearchMention,
  onAddMention,
  onRemoveMention,
  linkedinConnected,
  autosave,
  refining,
  onRefine,
  onSaveDraft,
  onSchedule,
  onPublish,
  publishing,
  scheduling,
  recognitionScore,
}: {
  content: string
  setContent: (v: string) => void
  variations: string[]
  activeVariation: number
  onSelectVariation: (i: number) => void
  author: { name: string; headline: string; avatarUrl?: string | null }
  media: EditorMedia
  onAddImage: (file: File) => void
  onRemoveMedia: () => void
  uploadingMedia: boolean
  mentions: PostMention[]
  detectedNames: string[]
  onSearchMention: (q: string) => Promise<{ candidates: TagCandidate[] } | { error: string }>
  onAddMention: (c: TagCandidate) => void
  onRemoveMention: (urn: string) => void
  linkedinConnected: boolean
  autosave: "idle" | "saving" | "saved"
  refining: boolean
  onRefine: (instruction: string) => void
  onSaveDraft: () => void
  onSchedule: (whenIso: string) => void
  onPublish: () => void
  publishing: boolean
  scheduling: boolean
  recognitionScore?: number | null
}) {
  const fileInputRef = React.useRef<HTMLInputElement>(null)
  const [showSchedule, setShowSchedule] = React.useState(false)
  const { status, start, stop } = useVoiceCapture((text) =>
    setContent(content ? `${content.trim()}\n\n${text}` : text)
  )
  const recording = status === "recording"
  const over = content.length > LINKEDIN_LIMIT

  return (
    <section className="rounded-2xl border border-border/70 bg-card/40 p-4 sm:p-5">
      {/* variation tabs + voice badge */}
      <div className="mb-3 flex items-center gap-2">
        <div className="flex gap-1">
          {variations.map((_, i) => (
            <button
              key={i}
              onClick={() => onSelectVariation(i)}
              className={`rounded-lg border px-2.5 py-1 text-xs transition-colors ${i === activeVariation ? "border-transparent bg-muted text-foreground" : "border-border/70 text-muted-foreground hover:text-foreground"}`}
            >
              Take {i + 1}
            </button>
          ))}
        </div>
        <span className="ml-auto inline-flex items-center gap-1.5 text-xs text-muted-foreground/70">
          <span className="size-1.5 rounded-full bg-signal" /> in your voice
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 @[820px]/main:grid-cols-[1.05fr_0.95fr]">
        {/* editor */}
        <div>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={11}
            className="w-full resize-none rounded-xl border border-border/80 bg-background/40 px-4 py-3.5 text-[0.9rem] leading-relaxed text-foreground outline-none transition-colors focus:border-foreground/30"
          />
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <button
              onClick={recording ? stop : start}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition-colors ${recording ? "border-signal/40 bg-signal/15 text-signal" : "border-border/70 text-muted-foreground hover:text-foreground"}`}
            >
              {recording ? <Square className="size-3 fill-current" /> : <Mic className="size-3.5" />}
              {recording ? "Stop" : "Add a line by voice"}
            </button>
            <button
              onClick={() => onRefine("Make the hook punchier without changing the meaning.")}
              disabled={refining}
              className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-border px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50"
            >
              <Sparkles className="size-3.5" /> Make the hook punchier
            </button>
            <button
              onClick={() => onRefine("Tighten this. Cut filler, keep every specific detail.")}
              disabled={refining}
              className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-border px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50"
            >
              <Scissors className="size-3.5" /> Tighten
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadingMedia || !!media}
              className="inline-flex items-center gap-1.5 rounded-full border border-border/70 px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50"
            >
              <ImagePlus className="size-3.5" /> {uploadingMedia ? "Uploading…" : "Add image"}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) onAddImage(f)
                e.target.value = ""
              }}
            />
            <span className={`ml-auto text-xs tabular-nums ${over ? "text-destructive" : "text-muted-foreground/50"}`}>
              {content.length} / {LINKEDIN_LIMIT}
            </span>
          </div>

          {/* attached media thumbnail */}
          {media && (
            <div className="mt-3 flex items-center gap-3 rounded-xl border border-border/70 bg-background/40 p-2">
              {media.type === "image" ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={media.url} alt="" className="size-12 rounded-lg object-cover" />
              ) : (
                <video src={media.url} className="size-12 rounded-lg object-cover" />
              )}
              <span className="flex-1 text-xs text-muted-foreground">Image attached. It&rsquo;ll post with your text.</span>
              <button onClick={onRemoveMedia} className="grid size-7 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-black/5 hover:text-foreground dark:hover:bg-white/5" aria-label="Remove image">
                <X className="size-4" />
              </button>
            </div>
          )}
          {refining && <p className="mt-2 text-xs text-muted-foreground">Reworking in your voice…</p>}

          {/* tagging */}
          <TagPanel
            mentions={mentions}
            detectedNames={detectedNames}
            connected={linkedinConnected}
            onSearch={onSearchMention}
            onAdd={onAddMention}
            onRemove={onRemoveMention}
          />
        </div>

        {/* preview */}
        <LinkedInPreview content={content} name={author.name} headline={author.headline} avatarUrl={author.avatarUrl} mediaUrl={media?.url} mediaType={media?.type} />
      </div>

      {/* action bar */}
      <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-border/50 pt-4">
        <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground/60">
          {autosave === "saving" ? "Saving…" : autosave === "saved" ? (<><Check className="size-3.5 text-signal" /> Saved as draft</>) : "Auto-saves as you write"}
        </span>
        {recognitionScore != null && (
          <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
            recognitionScore >= 7
              ? "border-green-500/30 bg-green-500/10 text-green-600 dark:text-green-400"
              : recognitionScore >= 5
              ? "border-yellow-500/30 bg-yellow-500/10 text-yellow-600 dark:text-yellow-400"
              : "border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400"
          }`}>
            <span className={`size-1.5 rounded-full ${
              recognitionScore >= 7 ? "bg-green-500" : recognitionScore >= 5 ? "bg-yellow-500" : "bg-red-500"
            }`} />
            Sounds like you: {recognitionScore}/10
          </span>
        )}
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <button onClick={onSaveDraft} className="rounded-full border border-border px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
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
