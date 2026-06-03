/** Shared formatting helpers for post cards, the library, and the calendar. */

/** Tailwind classes per post status, used by status badges. */
export const STATUS_BADGE: Record<string, string> = {
  draft: "bg-muted text-muted-foreground",
  review: "bg-primary/10 text-primary",
  scheduled: "bg-foreground/10 text-foreground",
  publishing: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
  published: "bg-signal/15 text-signal",
  failed: "bg-destructive/15 text-destructive",
}

/** "just now" / "5m ago" / "3h ago" / "2d ago". */
export function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const m = Math.floor(diff / 60000)
  if (m < 1) return "just now"
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  return `${Math.floor(h / 24)}d ago`
}

/** "Tue 9:00 AM" — compact scheduled-time label. */
export function formatScheduled(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-US", {
    weekday: "short",
    hour: "numeric",
    minute: "2-digit",
  })
}

/** "9:00 AM" — clock only. */
export function formatTime(dateStr: string): string {
  return new Date(dateStr).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  })
}

/** ISO timestamp -> value for <input type="datetime-local"> in local time. */
export function toLocalInput(iso: string | null): string {
  if (!iso) return ""
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** Local YYYY-MM-DD key for bucketing posts into calendar days. */
export function localDayKey(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}
