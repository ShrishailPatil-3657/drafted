"use client"

import * as React from "react"
import { ArrowLeft, Mic, RotateCcw, Square, ThumbsDown } from "lucide-react"
import { useVoiceCapture } from "./use-voice-capture"

const TAKE_LABELS = ["Take 1", "Take 2", "Take 3"]

const REASONS: { key: string; label: string }[] = [
  { key: "too_formal", label: "Too formal" },
  { key: "too_long", label: "Too long" },
  { key: "not_my_voice", label: "Not my voice" },
  { key: "generic", label: "Too generic" },
  { key: "other", label: "Something else" },
]

function Card({
  text,
  label,
  onSelect,
  onDislike,
}: {
  text: string
  label: string
  onSelect: () => void
  onDislike: (reason: string) => void
}) {
  const [asking, setAsking] = React.useState(false)
  const [dismissed, setDismissed] = React.useState(false)

  return (
    <div className="relative flex flex-col rounded-2xl border border-border/70 bg-card/40 p-4 transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]">
      {dismissed && (
        <div className="absolute inset-0 z-10 grid place-items-center rounded-2xl bg-background/70 backdrop-blur-[1px]">
          <span className="text-xs font-medium text-muted-foreground">Noted. We&rsquo;ll learn from this.</span>
        </div>
      )}

      <span className="text-[0.62rem] font-semibold uppercase tracking-widest text-muted-foreground/70">{label}</span>

      {/* clickable body → select */}
      <button onClick={onSelect} className="group mt-2.5 flex-1 text-left">
        <p className="line-clamp-10 whitespace-pre-line text-[0.82rem] leading-relaxed text-foreground/85 group-hover:text-foreground">
          {text}
        </p>
      </button>

      <div className="mt-3 border-t border-border/50 pt-3">
        {asking ? (
          <div>
            <p className="mb-2 text-[0.62rem] font-medium uppercase tracking-wide text-muted-foreground/70">What&rsquo;s off?</p>
            <div className="flex flex-wrap gap-1.5">
              {REASONS.map((r) => (
                <button
                  key={r.key}
                  onClick={() => {
                    onDislike(r.key)
                    setDismissed(true)
                  }}
                  className="rounded-full border border-border px-2.5 py-1 text-[0.7rem] text-muted-foreground transition-colors hover:border-foreground/40 hover:text-foreground"
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between">
            <span className="text-[0.66rem] text-muted-foreground/60">{text.length} chars</span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setAsking(true)}
                title="Not my type"
                className="grid size-7 place-items-center rounded-full text-muted-foreground/60 transition-colors hover:bg-black/5 hover:text-foreground dark:hover:bg-white/5"
              >
                <ThumbsDown className="size-3.5" />
              </button>
              <button
                onClick={onSelect}
                className="rounded-full bg-foreground px-3 py-1 text-[0.7rem] font-semibold text-background"
              >
                Use this
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export function Variations({
  variations,
  onSelect,
  onRegenerate,
  onBack,
  onDislike,
  regenerating,
}: {
  variations: string[]
  onSelect: (index: number) => void
  onRegenerate: (notes: string) => void
  onBack: () => void
  onDislike: (index: number, reason: string) => void
  regenerating: boolean
}) {
  const [notes, setNotes] = React.useState("")
  const { status, error, start, stop } = useVoiceCapture((text) =>
    setNotes(notes ? `${notes.trim()} ${text}` : text)
  )
  const recording = status === "recording"
  const transcribing = status === "transcribing"

  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <button onClick={onBack} disabled={regenerating} className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50">
          <ArrowLeft className="size-3.5" /> Edit your idea
        </button>
        <span className="text-xs text-muted-foreground/60">Pick one to refine, or tell us what to change</span>
      </div>

      <div className="grid grid-cols-1 gap-3 @[820px]/main:grid-cols-3">
        {variations.map((text, i) => (
          <Card
            key={i}
            text={text}
            label={TAKE_LABELS[i] ?? `Take ${i + 1}`}
            onSelect={() => onSelect(i)}
            onDislike={(reason) => onDislike(i, reason)}
          />
        ))}
      </div>

      {/* refine-with-notes bar */}
      <div className="mt-4 rounded-2xl border border-border/70 bg-card/40 p-4">
        <p className="text-[0.6rem] font-medium uppercase tracking-wide text-muted-foreground/70">
          Not quite right? Tell us what to change
        </p>
        <div className="relative mt-2.5">
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Shorter. Lean into the emotional part. Add a soft CTA at the end. Talk or type."
            rows={2}
            className="w-full resize-none rounded-xl border border-border/80 bg-background/40 px-3.5 py-3 pr-11 text-sm leading-relaxed text-foreground outline-none transition-colors placeholder:text-muted-foreground/50 focus:border-foreground/30"
          />
          <button
            onClick={recording ? stop : start}
            disabled={transcribing}
            className={`absolute bottom-2.5 right-2.5 grid size-8 place-items-center rounded-full border transition-colors disabled:opacity-50 ${recording ? "border-signal/40 bg-signal/15 text-signal" : "border-border bg-card text-muted-foreground hover:text-foreground"}`}
            aria-label={recording ? "Stop recording" : "Dictate your notes"}
          >
            {recording ? <Square className="size-3.5 fill-current" /> : <Mic className="size-4" />}
          </button>
        </div>
        <div className="mt-3 flex items-center justify-between">
          <span className="text-xs text-muted-foreground/60">
            {recording ? (
              <span className="inline-flex items-center gap-1.5 text-signal"><span className="size-2 animate-pulse rounded-full bg-signal" /> Listening</span>
            ) : transcribing ? "Transcribing…" : error ? <span className="text-destructive">{error}</span> : "We'll rewrite all three with your notes"}
          </span>
          <button
            onClick={() => onRegenerate(notes)}
            disabled={regenerating || recording || transcribing}
            className="inline-flex items-center gap-2 rounded-full bg-foreground px-4 py-2 text-sm font-semibold text-background transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98] disabled:opacity-40"
          >
            <RotateCcw className={`size-3.5 ${regenerating ? "animate-spin" : ""}`} />
            {regenerating ? "Rewriting…" : notes.trim() ? "Regenerate with notes" : "Regenerate"}
          </button>
        </div>
      </div>
    </section>
  )
}
