"use client"

import { useCallback, useSyncExternalStore } from "react"
import { createCapture } from "@/actions/posts"
import { enqueueCapture } from "@/lib/pwa/capture-queue"

function subscribeOnline(callback: () => void) {
  window.addEventListener("online", callback)
  window.addEventListener("offline", callback)
  return () => {
    window.removeEventListener("online", callback)
    window.removeEventListener("offline", callback)
  }
}

export type CaptureOutcome =
  | { ok: true; queued: false } // sent to the server now
  | { ok: true; queued: true } // saved offline, will sync later
  | { ok: false; error: string }

/**
 * Capture submission that survives a dropped connection. Online, it goes
 * straight through `createCapture` (unchanged behavior). Offline, it persists
 * the thought to IndexedDB and asks the service worker to replay it when the
 * network returns — so a founder on a flaky train never loses an idea.
 */
export function useOfflineCapture() {
  // Assume online during SSR so the first paint matches the common case.
  const online = useSyncExternalStore(
    subscribeOnline,
    () => navigator.onLine,
    () => true
  )

  const submitCapture = useCallback(
    async (rawText: string, source: "voice" | "text"): Promise<CaptureOutcome> => {
      // Voice transcription needs the network, so only text queues offline.
      if (navigator.onLine || source === "voice") {
        const res = await createCapture({ rawText, source })
        return res.success
          ? { ok: true, queued: false }
          : { ok: false, error: res.error }
      }

      try {
        await enqueueCapture({ rawText, source })
        // Ask for a background sync; harmless if unsupported (we also drain on
        // the `online` event via PwaRegister).
        const reg = await navigator.serviceWorker.ready
        const withSync = reg as ServiceWorkerRegistration & {
          sync?: { register: (tag: string) => Promise<void> }
        }
        await withSync.sync?.register("capture-sync").catch(() => {})
        return { ok: true, queued: true }
      } catch {
        return { ok: false, error: "Could not save offline. Try again." }
      }
    },
    []
  )

  return { online, submitCapture }
}
