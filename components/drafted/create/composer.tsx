"use client"

import { ArrowRight, Keyboard, Mic, Square } from "lucide-react"
import { ANGLES, type PostAngle } from "@/lib/create/angles"
import { useVoiceCapture } from "./use-voice-capture"

type Mode = "voice" | "text"

export function Composer({
  idea,
  setIdea,
  angle,
  setAngle,
  customAngle,
  setCustomAngle,
  mode,
  setMode,
  onGenerate,
  generating,
}: {
  idea: string
  setIdea: (v: string) => void
  angle: PostAngle
  setAngle: (a: PostAngle) => void
  customAngle: string
  setCustomAngle: (v: string) => void
  mode: Mode
  setMode: (m: Mode) => void
  onGenerate: () => void
  generating: boolean
}) {
  const ideaVoice = useVoiceCapture((text) =>
    setIdea(idea ? `${idea.trim()} ${text}` : text)
  )
  const customVoice = useVoiceCapture((text) =>
    setCustomAngle(customAngle ? `${customAngle.trim()} ${text}` : text)
  )

  const activeVoice = angle === "other" ? customVoice : ideaVoice
  const { status, error, start, stop } = ideaVoice
  const recording = status === "recording"
  const transcribing = status === "transcribing"

  return (
    <section className="rounded-2xl border border-border/70 bg-card/40 p-5 sm:p-6">
      {/* mode toggle + live state */}
      <div className="flex items-center justify-between">
        <div className="inline-flex gap-1 rounded-xl border border-border/70 p-1">
          <button
            onClick={() => setMode("voice")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${mode === "voice" ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"}`}
          >
            <Mic className="size-3.5" /> Voice
          </button>
          <button
            onClick={() => setMode("text")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${mode === "text" ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"}`}
          >
            <Keyboard className="size-3.5" /> Text
          </button>
        </div>
        {recording && (
          <span className="inline-flex items-center gap-2 text-xs font-medium text-signal">
            <span className="size-2 animate-pulse rounded-full bg-signal" /> Listening
          </span>
        )}
        {transcribing && <span className="text-xs text-muted-foreground">Transcribing…</span>}
      </div>

      {/* voice-mode hero mic — green to invite the founder to just talk */}
      {mode === "voice" && (
        <div className="mt-5 flex items-center gap-4">
          <button
            onClick={recording ? stop : start}
            disabled={transcribing}
            className="relative grid size-14 shrink-0 place-items-center rounded-full border border-signal/45 bg-signal/15 text-signal transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-signal/20 disabled:opacity-50"
            aria-label={recording ? "Stop recording" : "Start recording"}
          >
            {!recording && !transcribing && (
              <span className="absolute inset-0 animate-ping rounded-full border border-signal/40 opacity-60" />
            )}
            {recording ? <Square className="size-5 fill-current" /> : <Mic className="size-6" />}
          </button>
          <p className="text-sm text-muted-foreground">
            {recording ? "Talking… tap to stop when you're done." : "Tap and talk. What happened this week?"}
          </p>
        </div>
      )}

      {/* editable transcript / text input — always present, always editable */}
      <div className="relative mt-4">
        <label className="absolute -top-2 left-3 bg-card px-1.5 text-[0.6rem] font-medium uppercase tracking-wide text-muted-foreground/70">
          {mode === "voice" ? "Transcript · editable" : "Your idea"}
        </label>
        <textarea
          value={idea}
          onChange={(e) => setIdea(e.target.value)}
          placeholder={mode === "voice" ? "Your words will appear here. Fix anything we mishear." : "Write your idea. Talk or type, however you think best."}
          rows={4}
          className="w-full resize-none rounded-xl border border-border/80 bg-background/40 px-4 py-3.5 text-[0.95rem] leading-relaxed text-foreground outline-none transition-colors placeholder:text-muted-foreground/50 focus:border-foreground/30"
        />
        {mode === "text" && (
          <button
            onClick={recording ? stop : start}
            disabled={transcribing}
            className={`absolute bottom-3 right-3 grid size-8 place-items-center rounded-full border transition-colors disabled:opacity-50 ${recording ? "border-signal/40 bg-signal/15 text-signal" : "border-border bg-card text-muted-foreground hover:text-foreground"}`}
            aria-label={recording ? "Stop recording" : "Dictate"}
          >
            {recording ? <Square className="size-3.5 fill-current" /> : <Mic className="size-4" />}
          </button>
        )}
      </div>
      {error && <p className="mt-2 text-xs text-destructive">{error}</p>}

      {/* angle plays */}
      <div className="mt-5">
        <p className="mb-2 text-[0.6rem] font-medium uppercase tracking-wide text-muted-foreground/70">Angle</p>
        <div className="flex flex-wrap gap-2">
          {ANGLES.map((a) => (
            <button
              key={a.key}
              onClick={() => setAngle(a.key)}
              title={a.hint}
              className={`rounded-full border px-3.5 py-2 text-xs font-medium transition-colors ${angle === a.key ? "border-foreground bg-foreground text-background" : "border-border text-muted-foreground hover:text-foreground"}`}
            >
              {a.label}
            </button>
          ))}
        </div>

        {/* Custom angle input — shown only when "Other" is selected */}
        {angle === "other" && (
          <div className="relative mt-3">
            <textarea
              value={customAngle}
              onChange={(e) => setCustomAngle(e.target.value)}
              placeholder={
                customVoice.status === "recording"
                  ? "Listening…"
                  : customVoice.status === "transcribing"
                    ? "Transcribing…"
                    : "Describe your angle — e.g. \"Make it a cautionary tale about hiring too fast\""
              }
              rows={2}
              className="w-full resize-none rounded-xl border border-border/80 bg-background/40 px-4 py-3 pr-11 text-sm leading-relaxed text-foreground outline-none transition-colors placeholder:text-muted-foreground/50 focus:border-foreground/30"
            />
            <button
              onClick={customVoice.status === "recording" ? customVoice.stop : customVoice.start}
              disabled={customVoice.status === "transcribing"}
              className={`absolute bottom-3 right-3 grid size-8 place-items-center rounded-full border transition-colors disabled:opacity-50 ${customVoice.status === "recording" ? "border-signal/40 bg-signal/15 text-signal" : "border-border bg-card text-muted-foreground hover:text-foreground"}`}
              aria-label={customVoice.status === "recording" ? "Stop recording" : "Dictate angle"}
            >
              {customVoice.status === "recording" ? <Square className="size-3.5 fill-current" /> : <Mic className="size-4" />}
            </button>
            {customVoice.error && <p className="mt-1 text-xs text-destructive">{customVoice.error}</p>}
          </div>
        )}
      </div>

      {/* generate */}
      <div className="mt-6 flex items-center justify-between gap-3 border-t border-border/50 pt-5">
        <span className="text-xs text-muted-foreground/70">
          In your voice · {angle === "other" ? (customAngle.trim() ? "Custom angle" : "Other") : ANGLES.find((a) => a.key === angle)?.label}
        </span>
        <button
          onClick={onGenerate}
          disabled={!idea.trim() || generating || recording || transcribing || (angle === "other" && !customAngle.trim())}
          className="group inline-flex items-center gap-2 rounded-full bg-foreground py-2.5 pl-4 pr-2.5 text-sm font-semibold text-background transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98] disabled:opacity-40"
        >
          {generating ? "Thinking…" : "Generate 3"}
          <span className="grid size-5 place-items-center rounded-full bg-background/15 transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-0.5">
            <ArrowRight className="size-3" />
          </span>
        </button>
      </div>
    </section>
  )
}
