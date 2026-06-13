"use client"

import { useEffect, useRef } from "react"

const HEARTBEAT_MS = 60_000
const ENDPOINT = "/api/activity"

/**
 * Tracks a single product visit for admin activity analytics. Opens a session
 * on mount, heartbeats every 60s while the tab is visible, and closes the
 * session on unload via sendBeacon (survives tab close). One session row per
 * visit — not one row per heartbeat — keeps the table lean.
 *
 * Mounted once in the dashboard layout. Renders nothing.
 */
export function ActivityTracker() {
  const sessionId = useRef<string | null>(null)

  useEffect(() => {
    let cancelled = false
    let timer: ReturnType<typeof setInterval> | null = null

    const post = (body: Record<string, unknown>) =>
      fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        keepalive: true,
      })

    const heartbeat = () => {
      if (document.visibilityState !== "visible" || !sessionId.current) return
      post({ action: "heartbeat", sessionId: sessionId.current }).catch(() => {})
    }

    const startHeartbeat = () => {
      if (timer) return
      timer = setInterval(heartbeat, HEARTBEAT_MS)
    }

    const stopHeartbeat = () => {
      if (timer) {
        clearInterval(timer)
        timer = null
      }
    }

    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        heartbeat()
        startHeartbeat()
      } else {
        stopHeartbeat()
        // A hidden tab may be backgrounded for a while or closed outright —
        // flush a heartbeat so time-spent stays accurate either way.
        if (sessionId.current) {
          const blob = new Blob(
            [JSON.stringify({ action: "heartbeat", sessionId: sessionId.current })],
            { type: "application/json" }
          )
          navigator.sendBeacon(ENDPOINT, blob)
        }
      }
    }

    const onPageHide = () => {
      stopHeartbeat()
      if (!sessionId.current) return
      const blob = new Blob(
        [JSON.stringify({ action: "end", sessionId: sessionId.current })],
        { type: "application/json" }
      )
      navigator.sendBeacon(ENDPOINT, blob)
    }

    // Open the session.
    post({ action: "start" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { sessionId?: string } | null) => {
        if (cancelled || !data?.sessionId) return
        sessionId.current = data.sessionId
        startHeartbeat()
      })
      .catch(() => {})

    document.addEventListener("visibilitychange", onVisibility)
    window.addEventListener("pagehide", onPageHide)

    return () => {
      cancelled = true
      stopHeartbeat()
      document.removeEventListener("visibilitychange", onVisibility)
      window.removeEventListener("pagehide", onPageHide)
      // SPA navigation away from the dashboard tree ends the session too.
      onPageHide()
    }
  }, [])

  return null
}
