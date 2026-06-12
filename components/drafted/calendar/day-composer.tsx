"use client"

import { useState } from "react"
import { Check, ChevronDown, ChevronUp, Loader2, X } from "lucide-react"
import { angleLabel } from "@/lib/create/angles"
import type { Schedulable } from "./types"

const SUGGESTED = [
  { label: "7:00 AM", h: 7, m: 0 },
  { label: "9:00 AM", h: 9, m: 0 },
  { label: "12:00 PM", h: 12, m: 0 },
  { label: "5:00 PM", h: 17, m: 0 },
  { label: "8:00 PM", h: 20, m: 0 },
]

function smartHourForDay(day: Date): { h: number; m: number } {
  const now = new Date()
  const isToday =
    day.getFullYear() === now.getFullYear() &&
    day.getMonth() === now.getMonth() &&
    day.getDate() === now.getDate()

  if (!isToday) return { h: 9, m: 0 }

  const next = SUGGESTED.find((s) => {
    const cand = new Date()
    cand.setHours(s.h, s.m, 0, 0)
    return cand.getTime() > now.getTime() + 30 * 60_000
  })
  // No suggested slot left today — default to 1 hour from now, capped at 23:00
  const fallbackH = Math.min(now.getHours() + 1, 23)
  return next ?? { h: fallbackH, m: 0 }
}

export function DayComposer({
  day,
  drafts,
  onClose,
  onSchedule,
}: {
  day: Date
  dayKey: string
  drafts: Schedulable[]
  onClose: () => void
  onSchedule: (draftId: string, iso: string) => Promise<string | null>
}) {
  const { h: defaultH, m: defaultM } = smartHourForDay(day)
  const [selectedId, setSelectedId] = useState(drafts[0]?.id ?? "")
  const [hour, setHour] = useState(defaultH)
  const [minute, setMinute] = useState(defaultM)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const dateLabel = day.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  })

  function applyTime(h: number, m: number) {
    setHour(h)
    setMinute(m)
  }
  function adjustHour(delta: number) { setHour((h) => (h + delta + 24) % 24) }
  function adjustMinute(delta: number) {
    setMinute((m) => {
      const snapped = Math.round(m / 15) * 15
      return ((snapped + delta) % 60 + 60) % 60
    })
  }
  function toggleAmPm() { setHour((h) => (h < 12 ? h + 12 : h - 12)) }

  async function confirm() {
    if (!selectedId) return
    setBusy(true)
    setError(null)
    const d = new Date(day)
    d.setHours(hour, minute, 0, 0)
    const err = await onSchedule(selectedId, d.toISOString())
    setBusy(false)
    if (err) setError(err)
    else onClose()
  }

  const displayHour = hour % 12 === 0 ? 12 : hour % 12
  const amPm = hour < 12 ? "AM" : "PM"

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal>
      {/* backdrop */}
      <div className="absolute inset-0 bg-black/40" onClick={onClose} aria-hidden />

      <div className="relative z-10 w-full max-w-sm rounded-t-2xl border border-border bg-popover p-5 shadow-xl sm:rounded-2xl">
        {/* header */}
        <div className="mb-4 flex items-start justify-between gap-2">
          <div>
            <p className="text-base font-semibold">Schedule a post</p>
            <p className="mt-0.5 text-sm text-muted-foreground">{dateLabel}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid size-7 shrink-0 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* draft list */}
        <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
          Pick a draft
        </p>
        <div className="mb-5 max-h-52 overflow-y-auto rounded-xl border border-border">
          {drafts.map((d, i) => {
            const selected = d.id === selectedId
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => setSelectedId(d.id)}
                className={[
                  "flex w-full items-start gap-3 px-3 py-2.5 text-left transition-colors",
                  i > 0 ? "border-t border-border/60" : "",
                  selected ? "bg-foreground/6" : "hover:bg-muted/60",
                ].join(" ")}
              >
                <span
                  className={[
                    "mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border text-[10px]",
                    selected
                      ? "border-foreground bg-foreground text-background"
                      : "border-border",
                  ].join(" ")}
                >
                  {selected && <Check className="size-2.5 stroke-3" />}
                </span>
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="line-clamp-2 text-xs leading-relaxed text-foreground/90">
                    {d.content.replace(/\s+/g, " ").trim() || "Untitled draft"}
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    {angleLabel(d.angle)}
                  </span>
                </span>
              </button>
            )
          })}
        </div>

        {/* time */}
        <p className="mb-2.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
          Time
        </p>

        {/* suggested slots */}
        <div className="mb-3 flex flex-wrap gap-1.5">
          {SUGGESTED.map((s) => {
            const active = hour === s.h && minute === s.m
            const cand = new Date(day)
            cand.setHours(s.h, s.m, 0, 0)
            const isPastSlot = cand.getTime() <= Date.now()
            return (
              <button
                key={s.label}
                type="button"
                disabled={isPastSlot}
                onClick={() => applyTime(s.h, s.m)}
                className={[
                  "rounded-full border px-3 py-1 text-xs font-medium transition-all",
                  isPastSlot
                    ? "cursor-not-allowed border-border/30 text-muted-foreground/40"
                    : active
                      ? "border-transparent bg-foreground text-background"
                      : "border-border/70 text-muted-foreground hover:border-foreground/30 hover:text-foreground",
                ].join(" ")}
              >
                {s.label}
              </button>
            )
          })}
        </div>

        {/* spinner */}
        <div className="mb-4 flex items-center justify-center gap-3 rounded-xl border border-border/50 bg-muted/20 py-3">
          {/* hour */}
          <div className="flex flex-col items-center gap-1">
            <button
              type="button"
              onClick={() => adjustHour(1)}
              className="grid size-6 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <ChevronUp className="size-3.5" />
            </button>
            <span className="w-8 text-center text-xl font-semibold tabular-nums">
              {String(displayHour).padStart(2, "0")}
            </span>
            <button
              type="button"
              onClick={() => adjustHour(-1)}
              className="grid size-6 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <ChevronDown className="size-3.5" />
            </button>
          </div>

          <span className="mb-0.5 text-2xl font-light text-muted-foreground/60">:</span>

          {/* minute */}
          <div className="flex flex-col items-center gap-1">
            <button
              type="button"
              onClick={() => adjustMinute(15)}
              className="grid size-6 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <ChevronUp className="size-3.5" />
            </button>
            <span className="w-8 text-center text-xl font-semibold tabular-nums">
              {String(minute).padStart(2, "0")}
            </span>
            <button
              type="button"
              onClick={() => adjustMinute(-15)}
              className="grid size-6 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <ChevronDown className="size-3.5" />
            </button>
          </div>

          {/* AM/PM */}
          <button
            type="button"
            onClick={toggleAmPm}
            className="ml-1 rounded-lg border border-border/60 bg-background px-3 py-1.5 text-sm font-semibold transition-colors hover:bg-muted"
          >
            {amPm}
          </button>
        </div>

        {error && <p className="mb-3 text-xs text-destructive">{error}</p>}

        {/* actions */}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={confirm}
            disabled={busy || !selectedId}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-foreground py-2.5 text-sm font-semibold text-background transition-transform active:scale-95 disabled:opacity-50"
          >
            {busy ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
            Schedule it
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center gap-2 rounded-full border border-border px-5 py-2.5 text-sm font-medium text-foreground/80 transition-colors hover:text-foreground"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
}
