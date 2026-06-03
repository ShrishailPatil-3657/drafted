"use client"

import { useEffect } from "react"
import { usePostHog } from "posthog-js/react"

/**
 * Dropped into server-component layouts; receives the already-resolved user
 * identity and calls posthog.identify() once on mount so every subsequent
 * event is tied to the correct person in PostHog.
 */
export function PostHogIdentify({
  userId,
  email,
  name,
}: {
  userId: string
  email?: string | null
  name?: string | null
}) {
  const ph = usePostHog()

  useEffect(() => {
    if (!ph || !userId) return
    ph.identify(userId, {
      email: email ?? undefined,
      name: name ?? undefined,
    })
  }, [ph, userId, email, name])

  return null
}
