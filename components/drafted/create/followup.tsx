"use client"

import { ArrowLeft, ArrowRight, Mic, Square } from "lucide-react"
import { useVoiceCapture } from "./use-voice-capture"

function QuestionBox({
  question,
  answer,
  setAnswer,
  index,
}: {
  question: string
  answer: string
  setAnswer: (v: string) => void
  index: number
}) {
  const { status, error, start, stop } = useVoiceCapture((text) =>
    setAnswer(answer ? `${answer.trim()} ${text}` : text)
  )
  const recording = status === "recording"
  const transcribing = status === "transcribing"

  return (
    <div className="rounded-xl border border-[color-mix(in_oklch,var(--signal)_30%,transparent)] bg-signal-muted p-4 sm:p-5">
      <p className="text-[1.02rem] font-semibold leading-snug tracking-tight">{question}</p>
      {index === 0 && (
        <p className="mt-1 text-xs text-muted-foreground/80">The specific moment is almost always the hook.</p>
      )}

      <div className="relative mt-3.5">
        <textarea
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          placeholder="Answer in a line. Talk or type."
          rows={2}
          className="w-full resize-none rounded-lg border border-border/70 bg-background/60 px-3.5 py-3 pr-11 text-sm leading-relaxed text-foreground outline-none transition-colors placeholder:text-muted-foreground/50 focus:border-foreground/30"
        />
        <button
          onClick={recording ? stop : start}
          disabled={transcribing}
          className={`absolute bottom-2.5 right-2.5 grid size-8 place-items-center rounded-full border transition-colors disabled:opacity-50 ${recording ? "border-signal/40 bg-signal/15 text-signal" : "border-border bg-card text-muted-foreground hover:text-foreground"}`}
          aria-label={recording ? "Stop recording" : "Dictate answer"}
        >
          {recording ? <Square className="size-3.5 fill-current" /> : <Mic className="size-4" />}
        </button>
      </div>
      {recording && (
        <span className="mt-2 inline-flex items-center gap-2 text-xs font-medium text-signal">
          <span className="size-2 animate-pulse rounded-full bg-signal" /> Listening
        </span>
      )}
      {transcribing && <span className="mt-2 block text-xs text-muted-foreground">Transcribing…</span>}
      {error && <p className="mt-2 text-xs text-destructive">{error}</p>}
    </div>
  )
}

export function Followup({
  questions,
  answers,
  setAnswer,
  onContinue,
  onSkip,
  onBack,
  generating,
}: {
  questions: string[]
  answers: string[]
  setAnswer: (index: number, v: string) => void
  onContinue: () => void
  onSkip: () => void
  onBack: () => void
  generating: boolean
}) {
  const displayQuestions = questions.length > 0 ? questions : ["What was the most specific moment that led to this?"]

  return (
    <section className="rounded-2xl border border-border/70 bg-card/40 p-5 sm:p-6">
      <button onClick={onBack} disabled={generating} className="mb-3 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50">
        <ArrowLeft className="size-3.5" /> Edit your idea
      </button>

      <div className="flex flex-col gap-3">
        {displayQuestions.map((q, i) => (
          <QuestionBox
            key={i}
            question={q}
            answer={answers[i] ?? ""}
            setAnswer={(v) => setAnswer(i, v)}
            index={i}
          />
        ))}
      </div>

      <div className="mt-5 flex items-center justify-between">
        <button onClick={onSkip} disabled={generating} className="text-sm text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50">
          Skip · just write it
        </button>
        <button
          onClick={onContinue}
          disabled={generating}
          className="group inline-flex items-center gap-2 rounded-full bg-foreground py-2.5 pl-4 pr-2.5 text-sm font-semibold text-background transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98] disabled:opacity-40"
        >
          {generating ? "Writing…" : "Write my posts"}
          <span className="grid size-5 place-items-center rounded-full bg-background/15 transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-0.5">
            <ArrowRight className="size-3" />
          </span>
        </button>
      </div>
    </section>
  )
}
