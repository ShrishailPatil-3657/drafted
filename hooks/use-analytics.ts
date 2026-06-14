"use client"

import { usePostHog } from "posthog-js/react"

// All product events in one place — add new events here, never inline.
export type AnalyticsEvent =
  | { event: "thought_captured"; source: "voice" | "text" | "share"; word_count: number }
  | { event: "post_compose_started"; angle: string; mode: "voice" | "text" }
  | { event: "post_followup_completed"; angle: string }
  | { event: "post_followup_skipped"; angle: string }
  | { event: "post_variation_selected"; angle: string; variation_index: number; word_count: number }
  | { event: "post_variation_disliked"; angle: string; reason: string }
  | { event: "post_variations_regenerated"; angle: string }
  | { event: "post_draft_saved"; angle: string; word_count: number }
  | { event: "post_refined"; instruction: string }
  | { event: "post_image_uploaded"; file_type: string }
  | { event: "post_image_removed" }
  | { event: "post_mention_added"; entity_type: "person" | "organization" }
  | { event: "post_published"; angle: string; word_count: number; has_image: boolean; has_mentions: boolean }
  | { event: "post_scheduled"; angle: string; word_count: number; has_image: boolean }
  | { event: "linkedin_connect_clicked"; source: string }
  | { event: "voice_profile_created" }
  | { event: "onboarding_completed" }

export function useAnalytics() {
  const ph = usePostHog()

  function capture({ event, ...props }: AnalyticsEvent) {
    if (!ph) return
    ph.capture(event, props)
  }

  return { capture }
}
