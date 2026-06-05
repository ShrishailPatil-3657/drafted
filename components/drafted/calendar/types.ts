/** A post that lives on the calendar (has, or will have, a date). */
export type CalPost = {
  id: string
  content: string
  status: string
  angle: string | null
  scheduled_for: string | null
  published_at: string | null
  linkedin_post_urn: string | null
  publish_error: string | null
  created_at: string
}

/** A draft/review post the founder can drop onto a day. */
export type Schedulable = {
  id: string
  content: string
  status: string
  angle: string | null
}

/**
 * Mutation callbacks the board hands to the grid/agenda/chip. Each returns an
 * error string on failure, or null on success.
 */
export type BoardHandlers = {
  onSchedule: (draftId: string, iso: string) => Promise<string | null>
  onReschedule: (id: string, iso: string) => Promise<string | null>
  onPublishNow: (id: string) => Promise<string | null>
  onUnschedule: (id: string) => Promise<string | null>
  onRetry: (id: string) => Promise<string | null>
  onDelete: (id: string) => Promise<string | null>
  onDropToDay: (day: Date) => Promise<void>
  setDragId: (id: string | null) => void
  dragId: string | null
}
