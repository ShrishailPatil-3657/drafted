/**
 * Post "plays" — the angle a founder can pick to shape generation.
 * Client-safe (plain data, no server imports) so both the UI and the AI layer
 * share one source of truth.
 */
export type PostAngle = "raw" | "story" | "lesson" | "hot_take" | "playbook" | "win" | "other"

export type AngleMeta = {
  key: PostAngle
  label: string
  hint: string
  /** Generation instruction for this angle (used server-side in the prompt). */
  instruction: string
}

export const ANGLES: AngleMeta[] = [
  {
    key: "raw",
    label: "Raw thought",
    hint: "Dump it, we shape it",
    instruction:
      "Take their raw, unpolished thought and shape it into one clear, natural post. Keep their rough edges.",
  },
  {
    key: "story",
    label: "Story",
    hint: "Something that happened",
    instruction: "Tell it as a short narrative with a real arc: a moment, a turn, what changed.",
  },
  {
    key: "lesson",
    label: "Lesson",
    hint: "What you learned",
    instruction:
      "Open with the situation, land on the lesson. The lesson should feel earned, not generic.",
  },
  {
    key: "hot_take",
    label: "Hot take",
    hint: "A view that challenges",
    instruction:
      "Make a clear, contrarian point that respectfully challenges conventional wisdom. Back it with their experience.",
  },
  {
    key: "playbook",
    label: "Playbook",
    hint: "How you did it",
    instruction: "A practical, specific how-to: the concrete steps they took, in order. No fluff.",
  },
  {
    key: "win",
    label: "Win",
    hint: "Build in public",
    instruction:
      "Share the milestone honestly and specifically. Proud, not boastful. Include the real numbers or details.",
  },
  {
    key: "other",
    label: "Other",
    hint: "Your own angle",
    instruction: "Follow the founder's custom angle instructions.",
  },
]

export function angleInstruction(angle: string): string {
  return ANGLES.find((a) => a.key === angle)?.instruction ?? ANGLES[0]?.instruction ?? ""
}

/** Human label for an angle key — for display in the UI (e.g. review cards). */
export function angleLabel(angle: string | null): string {
  if (!angle) return "Post"
  return ANGLES.find((a) => a.key === angle)?.label ?? "Post"
}
