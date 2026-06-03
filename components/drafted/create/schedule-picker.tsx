"use client"

import * as React from "react"
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Loader2,
  X,
} from "lucide-react"

export const SUGGESTED_TIMES = [
  { label: "7:00 AM", h: 7, m: 0 },
  { label: "9:00 AM", h: 9, m: 0 },
  { label: "12:00 PM", h: 12, m: 0 },
  { label: "5:00 PM", h: 17, m: 0 },
  { label: "8:00 PM", h: 20, m: 0 },
]

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"]

function daysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate()
}

function firstWeekdayOffset(year: number, month: number) {
  const d = new Date(year, month, 1).getDay()
  return d === 0 ? 6 : d - 1
}

function isSameDay(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}

function isPast(d: Date) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return d < today
}

export function smartScheduleDefault(): Date {
  const now = new Date()
  const next = SUGGESTED_TIMES.find((s) => {
    const cand = new Date()
    cand.setHours(s.h, s.m, 0, 0)
    return cand.getTime() > now.getTime() + 30 * 60_000
  })
  const d = new Date()
  if (next) {
    d.setHours(next.h, next.m, 0, 0)
  } else {
    d.setDate(d.getDate() + 1)
    d.setHours(9, 0, 0, 0)
  }
  return d
}

export interface SchedulePickerProps {
  initial?: Date
  onConfirm: (iso: string) => void
  onCancel: () => void
  busy?: boolean
  /** Back button label shown above the calendar (for embedded use) */
  backLabel?: string
  /** Hide the footer Cancel button (use when the parent already has a close control) */
  hideCancel?: boolean
}

/** The inner content — calendar + time picker + footer. No overlay/backdrop. */
export function SchedulePickerBody({
  initial,
  onConfirm,
  onCancel,
  busy,
  backLabel,
  hideCancel,
}: SchedulePickerProps) {
  const today = React.useMemo(() => new Date(), [])
  const def = React.useMemo(() => initial ?? smartScheduleDefault(), [initial])

  const [viewYear, setViewYear] = React.useState(def.getFullYear())
  const [viewMonth, setViewMonth] = React.useState(def.getMonth())
  const [selDate, setSelDate] = React.useState<Date>(def)
  const [hour, setHour] = React.useState(def.getHours())
  const [minute, setMinute] = React.useState(def.getMinutes())

  const totalDays = daysInMonth(viewYear, viewMonth)
  const startOffset = firstWeekdayOffset(viewYear, viewMonth)
  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  })

  function prevMonth() {
    if (viewMonth === 0) {
      setViewMonth(11)
      setViewYear((y) => y - 1)
    } else setViewMonth((m) => m - 1)
  }
  function nextMonth() {
    if (viewMonth === 11) {
      setViewMonth(0)
      setViewYear((y) => y + 1)
    } else setViewMonth((m) => m + 1)
  }

  function selectDay(day: number) {
    const d = new Date(viewYear, viewMonth, day)
    if (isPast(d)) return
    setSelDate(d)
  }

  function applyTime(h: number, m: number) {
    setHour(h)
    setMinute(m)
  }
  function adjustHour(delta: number) {
    setHour((h) => (h + delta + 24) % 24)
  }
  function adjustMinute(delta: number) {
    setMinute((m) => {
      const snapped = Math.round(m / 15) * 15
      return ((snapped + delta) % 60 + 60) % 60
    })
  }
  function toggleAmPm() {
    setHour((h) => (h < 12 ? h + 12 : h - 12))
  }

  function confirm() {
    const d = new Date(selDate)
    d.setHours(hour, minute, 0, 0)
    onConfirm(d.toISOString())
  }

  const displayHour = hour % 12 === 0 ? 12 : hour % 12
  const amPm = hour < 12 ? "AM" : "PM"

  return (
    <>
      {/* optional back button */}
      {backLabel && (
        <button
          type="button"
          onClick={onCancel}
          className="mb-3 inline-flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" />
          {backLabel}
        </button>
      )}

      {/* ── Calendar ── */}
      <div className="mb-5">
        <div className="mb-3 flex items-center justify-between">
          <button
            type="button"
            onClick={prevMonth}
            className="grid size-7 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <ChevronLeft className="size-4" />
          </button>
          <span className="text-sm font-medium">{monthLabel}</span>
          <button
            type="button"
            onClick={nextMonth}
            className="grid size-7 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>

        <div className="grid grid-cols-7">
          {WEEKDAYS.map((d) => (
            <div
              key={d}
              className="py-1 text-center text-[10px] font-medium text-muted-foreground/50"
            >
              {d}
            </div>
          ))}
          {Array.from({ length: startOffset }).map((_, i) => (
            <div key={`pad-${i}`} />
          ))}
          {Array.from({ length: totalDays }).map((_, i) => {
            const day = i + 1
            const d = new Date(viewYear, viewMonth, day)
            const sel = isSameDay(d, selDate)
            const isToday = isSameDay(d, today)
            const past = isPast(d)
            return (
              <button
                key={day}
                type="button"
                disabled={past}
                onClick={() => selectDay(day)}
                className={[
                  "mx-auto my-0.5 flex size-8 items-center justify-center rounded-full text-xs font-medium transition-colors",
                  sel
                    ? "bg-foreground text-background"
                    : isToday
                      ? "text-foreground ring-1 ring-foreground/30"
                      : past
                        ? "cursor-not-allowed text-muted-foreground/25"
                        : "text-foreground/80 hover:bg-muted",
                ].join(" ")}
              >
                {day}
              </button>
            )
          })}
        </div>
      </div>

      <div className="mb-4 h-px bg-border/50" />

      {/* ── Time ── */}
      <div className="mb-5">
        <p className="mb-2.5 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/50">
          Time
        </p>

        {/* suggested slots */}
        <div className="mb-3 flex flex-wrap gap-1.5">
          {SUGGESTED_TIMES.map((s) => {
            const active = hour === s.h && minute === s.m
            return (
              <button
                key={s.label}
                type="button"
                onClick={() => applyTime(s.h, s.m)}
                className={[
                  "rounded-full border px-3 py-1 text-xs font-medium transition-all",
                  active
                    ? "border-transparent bg-foreground text-background"
                    : "border-border/70 text-muted-foreground hover:border-foreground/30 hover:text-foreground",
                ].join(" ")}
              >
                {s.label}
              </button>
            )
          })}
        </div>

        {/* hour/minute spinner */}
        <div className="flex items-center justify-center gap-3 rounded-xl border border-border/50 bg-muted/20 py-3">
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
      </div>

      {/* footer */}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={confirm}
          disabled={busy}
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-foreground py-2.5 text-sm font-semibold text-background transition-transform duration-200 active:scale-[0.98] disabled:opacity-50"
        >
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
          Schedule it
        </button>
        {!backLabel && !hideCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="inline-flex items-center justify-center rounded-full border border-border px-5 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground disabled:opacity-40"
          >
            Cancel
          </button>
        )}
      </div>
    </>
  )
}

/** Full-screen modal overlay wrapping the schedule picker. */
export function SchedulePicker(props: SchedulePickerProps) {
  React.useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape" && !props.busy) props.onCancel()
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [props])

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center"
      role="dialog"
      aria-modal
    >
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
        onClick={props.busy ? undefined : props.onCancel}
        aria-hidden
      />
      <div className="relative z-10 w-full max-w-sm rounded-t-2xl border border-border/80 bg-popover p-5 shadow-2xl sm:rounded-2xl">
        {/* close button */}
        <div className="mb-4 flex items-center justify-between border-b border-border/50 pb-4">
          <p className="text-sm font-semibold">Schedule post</p>
          <button
            type="button"
            onClick={props.onCancel}
            disabled={props.busy}
            aria-label="Close"
            className="grid size-7 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-40"
          >
            <X className="size-4" />
          </button>
        </div>
        <SchedulePickerBody {...props} />
      </div>
    </div>
  )
}
