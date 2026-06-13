"use client"

import * as React from "react"
import { AtSign, ImagePlus, Mic, Sparkles, Square, X } from "lucide-react"
import { LinkedInPreview } from "@/components/drafted/create/linkedin-preview"
import { TagPanel } from "@/components/drafted/create/tag-panel"
import { useVoiceCapture } from "@/components/drafted/create/use-voice-capture"
import { ImprovePanel } from "@/components/drafted/posts/improve-panel"
import type { UsePostEditor } from "@/hooks/use-post-editor"

const LINKEDIN_LIMIT = 3000

// Tagging needs LinkedIn URNs from the elevated People/Org search API, which this app
// doesn't have. Hidden until an alternative entity source or API access lands.
const TAGGING_ENABLED: boolean = false

export type PostEditorAuthor = { name: string; headline: string; avatarUrl?: string | null }

/**
 * The one shared post editor body, mounted by every surface (create flow, My Posts
 * panel, review queue). Owns the textarea, the Improve toolbar/panel, image upload,
 * @mention tagging, voice input, and the LinkedIn preview. It renders NO publish /
 * schedule / reject chrome — each host owns its own action bar.
 */
export function PostEditor({
  editor,
  author,
  linkedinConnected,
  readOnly = false,
  variations,
}: {
  editor: UsePostEditor
  author: PostEditorAuthor
  linkedinConnected: boolean
  readOnly?: boolean
  variations?: { items: string[]; active: number; onSelect: (i: number) => void }
}) {
  const {
    content,
    setContent,
    recognitionScore,
    refining,
    refine,
    followup,
    media,
    uploadingMedia,
    onAddImage,
    onRemoveMedia,
    mentions,
    detectedNames,
    onSearchMention,
    onAddMention,
    onRemoveMention,
  } = editor

  const fileInputRef = React.useRef<HTMLInputElement>(null)
  const [improving, setImproving] = React.useState(false)
  const [showPreview, setShowPreview] = React.useState(false)
  const [tagsOpen, setTagsOpen] = React.useState(false)

  const voice = useVoiceCapture((text) => setContent(content ? `${content.trim()}\n\n${text}` : text))
  const recording = voice.status === "recording"
  const transcribing = voice.status === "transcribing"
  const over = content.length > LINKEDIN_LIMIT

  return (
    <div>
      {/* variation tabs (create flow only) */}
      {variations && variations.items.length > 1 && (
        <div className="mb-3 flex items-center gap-2">
          <div className="flex gap-1">
            {variations.items.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => variations.onSelect(i)}
                className={`rounded-lg border px-2.5 py-1 text-xs transition-colors ${
                  i === variations.active
                    ? "border-transparent bg-muted text-foreground"
                    : "border-border/70 text-muted-foreground hover:text-foreground"
                }`}
              >
                Take {i + 1}
              </button>
            ))}
          </div>
          <span className="ml-auto inline-flex items-center gap-1.5 text-xs text-muted-foreground/70">
            <span className="size-1.5 rounded-full bg-signal" /> in your voice
          </span>
        </div>
      )}

      {/* recognition score */}
      {recognitionScore != null && (
        <div className="mb-3 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-muted-foreground">Sounds like you</span>
            <span
              className={`text-[11px] font-semibold tabular-nums ${
                recognitionScore >= 7 ? "text-green-500" : recognitionScore >= 5 ? "text-amber-500" : "text-red-500"
              }`}
            >
              {recognitionScore}/10
            </span>
          </div>
          <div className="h-1 w-full overflow-hidden rounded-full bg-muted">
            <div
              className={`h-full rounded-full transition-all ${
                recognitionScore >= 7 ? "bg-green-500" : recognitionScore >= 5 ? "bg-amber-500" : "bg-red-500"
              }`}
              style={{ width: `${recognitionScore * 10}%` }}
            />
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 @[820px]/main:grid-cols-[1.05fr_0.95fr]">
        <div>
          {/* textarea */}
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            disabled={readOnly}
            rows={12}
            maxLength={LINKEDIN_LIMIT}
            className="w-full resize-none rounded-xl border border-border bg-background px-3.5 py-3 text-sm leading-relaxed outline-none focus-visible:ring-2 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-70"
          />
          <div className="mt-1 flex justify-end">
            <span className={`text-[11px] tabular-nums ${over ? "text-destructive" : content.length > 2800 ? "text-amber-500" : "text-muted-foreground/50"}`}>
              {content.length}/{LINKEDIN_LIMIT}
            </span>
          </div>

          {/* toolbar */}
          {!readOnly && (
            <div className="mt-2.5 flex flex-wrap gap-2">
              <ToolBtn icon={<Sparkles className="size-3.5" />} label="Improve" active={improving} onClick={() => setImproving((v) => !v)} />
              <ToolBtn
                icon={<ImagePlus className="size-3.5" />}
                label={uploadingMedia ? "Uploading…" : "Image"}
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingMedia || !!media}
              />
              {TAGGING_ENABLED && (
                <TagToolBtn count={mentions.length} active={tagsOpen} onClick={() => setTagsOpen((v) => !v)} />
              )}
              <ToolBtn
                icon={recording ? <Square className="size-3.5 fill-current" /> : <Mic className="size-3.5" />}
                label={recording ? "Stop" : transcribing ? "…" : "Voice"}
                active={recording}
                onClick={() => (recording ? voice.stop() : void voice.start())}
                disabled={transcribing}
              />
              <ToolBtn icon={<AtSign className="size-3.5" />} label="Preview" active={showPreview} onClick={() => setShowPreview((v) => !v)} />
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
            </div>
          )}

          {/* Improve panel */}
          {improving && !readOnly && (
            <ImprovePanel
              refining={refining}
              onRefine={(instruction) => {
                refine(instruction)
              }}
              followup={followup}
              onClose={() => setImproving(false)}
            />
          )}

          {voice.error && <p className="mt-2 text-xs text-destructive">{voice.error}</p>}
          {refining && <p className="mt-2 text-xs text-muted-foreground">Reworking in your voice…</p>}

          {/* attached media */}
          {media && (
            <div className="mt-3 flex items-center gap-3 rounded-xl border border-border/70 bg-background/40 p-2">
              {media.type === "image" ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={media.url} alt="" className="size-12 rounded-lg object-cover" />
              ) : (
                <video src={media.url} className="size-12 rounded-lg object-cover" />
              )}
              <span className="flex-1 text-xs text-muted-foreground">Image attached. It&rsquo;ll post with your text.</span>
              {!readOnly && (
                <button onClick={onRemoveMedia} className="grid size-7 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-black/5 hover:text-foreground dark:hover:bg-white/5" aria-label="Remove image">
                  <X className="size-4" />
                </button>
              )}
            </div>
          )}

          {/* tagging */}
          {TAGGING_ENABLED && !readOnly && (
            <TagPanel
              mentions={mentions}
              detectedNames={detectedNames}
              connected={linkedinConnected}
              onSearch={onSearchMention}
              onAdd={onAddMention}
              onRemove={onRemoveMention}
              open={tagsOpen}
              onOpenChange={setTagsOpen}
            />
          )}
        </div>

        {/* preview — side-by-side on wide containers, toggle on narrow */}
        <div className={showPreview ? "" : "hidden @[820px]/main:block"}>
          <LinkedInPreview
            content={content}
            name={author.name}
            headline={author.headline}
            avatarUrl={author.avatarUrl}
            mediaUrl={media?.url}
            mediaType={media?.type}
          />
        </div>
      </div>
    </div>
  )
}

function ToolBtn({
  icon,
  label,
  active,
  onClick,
  disabled,
}: {
  icon: React.ReactNode
  label: string
  active?: boolean
  onClick: () => void
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-50 ${
        active ? "border-foreground/40 bg-foreground text-background" : "border-border text-muted-foreground hover:text-foreground"
      }`}
    >
      {icon}
      {label}
    </button>
  )
}

/** Tag entry point — scrolls/opens the TagPanel below. Kept as a labelled chip for
 *  toolbar parity; the TagPanel itself owns search + chips. */
function TagToolBtn({ count, active, onClick }: { count: number; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
        active ? "border-foreground/40 bg-foreground text-background" : "border-border text-muted-foreground hover:text-foreground"
      }`}
    >
      <AtSign className="size-3.5" />
      Tag people
      {count > 0 && <span className="rounded-full bg-muted px-1.5 text-[10px]">{count}</span>}
    </button>
  )
}
