"use client"

import { useState } from "react"
import { Loader2, Mic, Sparkles, Square, X } from "lucide-react"
import { HOOK_STYLES, QUICK_FIXES } from "@/lib/create/refine-presets"
import { useVoiceCapture } from "@/components/drafted/create/use-voice-capture"

type Tab = "hook" | "detail" | "rewrite" | "quick"

export type ImproveFollowup = {
  questions: string[]
  answers: string[]
  setAnswer: (i: number, v: string) => void
  loading: boolean
  load: () => void
  apply: () => void
}

/**
 * One tabbed refine surface, shared by every editor. Subsumes the old nested
 * "Sharpen" panel (hook styles + add-detail Q&A + direct rewrite) and the create
 * flow's inline quick-fix buttons. All actions route through `onRefine`.
 */
export function ImprovePanel({
  refining,
  onRefine,
  followup,
  onClose,
}: {
  refining: boolean
  onRefine: (instruction: string) => void
  followup: ImproveFollowup
  onClose: () => void
}) {
  const [tab, setTab] = useState<Tab>("hook")
  const [directInstruction, setDirectInstruction] = useState("")
  const [qIdx, setQIdx] = useState(0)

  const voice = useVoiceCapture((transcript) => {
    if (tab === "rewrite") {
      setDirectInstruction((prev) => (prev ? `${prev} ${transcript}` : transcript))
    } else if (tab === "detail") {
      followup.setAnswer(qIdx, followup.answers[qIdx] ? `${followup.answers[qIdx]} ${transcript}` : transcript)
    }
  })
  const recording = voice.status === "recording"
  const transcribing = voice.status === "transcribing"

  function selectTab(next: Tab) {
    setTab(next)
    if (next === "detail" && !followup.questions.length) followup.load()
  }

  const TABS: [Tab, string][] = [
    ["hook", "Change hook"],
    ["detail", "Add detail"],
    ["rewrite", "Rewrite"],
    ["quick", "Quick fixes"],
  ]

  return (
    <div className="mt-3 rounded-xl border border-primary/20 bg-primary/5 p-3 space-y-3">
      {/* Tab switcher */}
      <div className="flex flex-wrap gap-1 rounded-lg border border-border/60 bg-background p-0.5 w-fit">
        {TABS.map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => selectTab(key)}
            className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
              tab === key ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Tab: Change hook */}
      {tab === "hook" && (
        <>
          <p className="text-xs text-muted-foreground">Pick a hook style — rewrites only the opening line.</p>
          <div className="flex flex-wrap gap-1.5">
            {HOOK_STYLES.map((style) => (
              <button
                key={style.key}
                type="button"
                disabled={refining}
                onClick={() => onRefine(style.instruction)}
                className="rounded-full border border-border px-3 py-1.5 text-xs font-medium text-foreground/80 transition-colors hover:border-foreground/40 hover:text-foreground disabled:opacity-50"
              >
                {refining ? <Loader2 className="inline size-3 animate-spin mr-1" /> : null}
                {style.label}
              </button>
            ))}
          </div>
        </>
      )}

      {/* Tab: Add detail (follow-up Q&A) */}
      {tab === "detail" && (
        <>
          {followup.loading && !followup.questions.length ? (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" /> Digging into your idea…
            </p>
          ) : followup.questions.length > 0 ? (
            <>
              {followup.questions.length > 1 && (
                <div className="flex items-center gap-1.5">
                  {followup.questions.map((_, i) => (
                    <span
                      key={i}
                      className={`size-1.5 rounded-full transition-colors ${
                        i < qIdx ? "bg-primary" : i === qIdx ? "bg-foreground" : "bg-border"
                      }`}
                    />
                  ))}
                  <span className="ml-1 text-[11px] text-muted-foreground">
                    {qIdx + 1} of {followup.questions.length}
                  </span>
                </div>
              )}

              <p className="text-sm font-medium">{followup.questions[qIdx]}</p>

              <div className="flex items-end gap-2">
                <textarea
                  value={followup.answers[qIdx] ?? ""}
                  onChange={(e) => followup.setAnswer(qIdx, e.target.value)}
                  rows={2}
                  disabled={transcribing}
                  placeholder={recording ? "Listening…" : transcribing ? "Transcribing…" : "A specific detail works best"}
                  className="flex-1 resize-none rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/40 disabled:opacity-60"
                />
                <MicBtn recording={recording} transcribing={transcribing} onClick={() => (recording ? voice.stop() : void voice.start())} />
              </div>

              <div className="flex gap-2">
                {qIdx < followup.questions.length - 1 ? (
                  <PillBtn onClick={() => setQIdx((i) => i + 1)} disabled={!followup.answers[qIdx]?.trim()} primary>
                    Next →
                  </PillBtn>
                ) : (
                  <PillBtn
                    onClick={() => {
                      followup.apply()
                      setQIdx(0)
                    }}
                    disabled={!followup.answers[qIdx]?.trim() || refining}
                    primary
                  >
                    {refining ? <Loader2 className="size-3.5 animate-spin" /> : <Sparkles className="size-3.5" />}
                    Apply
                  </PillBtn>
                )}
                <PillBtn onClick={onClose}>
                  <X className="size-3.5" /> Cancel
                </PillBtn>
              </div>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">No follow-up needed — try another tab.</p>
          )}
          {voice.error && <p className="text-xs text-destructive">{voice.error}</p>}
        </>
      )}

      {/* Tab: Rewrite (direct instruction) */}
      {tab === "rewrite" && (
        <>
          <p className="text-xs text-muted-foreground">Tell me exactly what to change.</p>
          <div className="flex items-end gap-2">
            <textarea
              value={directInstruction}
              onChange={(e) => setDirectInstruction(e.target.value)}
              rows={2}
              disabled={transcribing}
              placeholder={recording ? "Listening…" : transcribing ? "Transcribing…" : "e.g. Make the hook shorter, add the $10k number"}
              className="flex-1 resize-none rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/40 disabled:opacity-60"
            />
            <MicBtn recording={recording} transcribing={transcribing} onClick={() => (recording ? voice.stop() : void voice.start())} />
          </div>
          {voice.error && <p className="text-xs text-destructive">{voice.error}</p>}
          <div className="flex gap-2">
            <PillBtn
              onClick={() => {
                if (directInstruction.trim()) onRefine(directInstruction.trim())
              }}
              disabled={!directInstruction.trim() || refining}
              primary
            >
              {refining ? <Loader2 className="size-3.5 animate-spin" /> : <Sparkles className="size-3.5" />}
              Rewrite
            </PillBtn>
            <PillBtn onClick={onClose}>
              <X className="size-3.5" /> Cancel
            </PillBtn>
          </div>
        </>
      )}

      {/* Tab: Quick fixes */}
      {tab === "quick" && (
        <>
          <p className="text-xs text-muted-foreground">One-tap improvements.</p>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_FIXES.map((fix) => (
              <button
                key={fix.key}
                type="button"
                disabled={refining}
                onClick={() => onRefine(fix.instruction)}
                className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-border px-3 py-1.5 text-xs font-medium text-foreground/80 transition-colors hover:border-foreground/40 hover:text-foreground disabled:opacity-50"
              >
                {refining ? <Loader2 className="size-3 animate-spin" /> : <Sparkles className="size-3.5" />}
                {fix.label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

function MicBtn({
  recording,
  transcribing,
  onClick,
}: {
  recording: boolean
  transcribing: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={transcribing}
      aria-label={recording ? "Stop" : "Speak"}
      className={`mb-0.5 grid size-9 shrink-0 place-items-center rounded-lg border transition-colors disabled:opacity-50 ${
        recording ? "border-transparent bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:text-foreground"
      }`}
    >
      {transcribing ? <Loader2 className="size-3.5 animate-spin" /> : recording ? <Square className="size-3.5 fill-current" /> : <Mic className="size-3.5" />}
    </button>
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
        primary ? "bg-foreground text-background active:scale-95" : "border border-border text-foreground/80 hover:text-foreground"
      }`}
    >
      {children}
    </button>
  )
}
