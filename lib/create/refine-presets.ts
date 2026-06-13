/**
 * Single source of truth for post-refinement presets shared across every editor
 * surface (create flow, My Posts panel, review queue). Previously duplicated in
 * each component — keep it here so the "Improve" experience is identical everywhere.
 */

export const HOOK_STYLES = [
  {
    key: "question",
    label: "Question",
    instruction:
      "Rewrite the opening hook as a compelling question that makes the reader stop and think.",
  },
  {
    key: "story",
    label: "Story moment",
    instruction:
      "Rewrite the opening hook by dropping into a specific moment — a scene, a sentence, a detail that pulls the reader in.",
  },
  {
    key: "bold",
    label: "Bold claim",
    instruction:
      "Rewrite the opening hook as a bold, direct statement the founder would stand behind.",
  },
  {
    key: "contrarian",
    label: "Contrarian",
    instruction:
      "Rewrite the opening hook by challenging the obvious take — the thing everyone assumes but is wrong about.",
  },
  {
    key: "number",
    label: "Data-led",
    instruction:
      "Rewrite the opening hook by leading with a specific number, stat, or concrete result.",
  },
  {
    key: "howto",
    label: "How-to",
    instruction:
      "Rewrite the opening hook as a direct, actionable line — what you do, not what happened.",
  },
] as const

export const QUICK_FIXES = [
  {
    key: "punchier",
    label: "Punchier hook",
    instruction: "Make the hook punchier without changing the meaning.",
  },
  {
    key: "tighten",
    label: "Tighten",
    instruction: "Tighten this. Cut filler, keep every specific detail.",
  },
] as const

/** Appended to hook-style instructions so only the opening line changes. */
export const HOOK_ONLY_SUFFIX =
  " Keep the body of the post intact — only change the opening hook."

export type HookStyle = (typeof HOOK_STYLES)[number]
export type QuickFix = (typeof QUICK_FIXES)[number]
