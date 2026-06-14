"use client"

import { useCallback, useState, useSyncExternalStore } from "react"
import { removePushSubscription, savePushSubscription } from "@/actions/push"

/** VAPID public key, base64url → the Uint8Array the Push API wants. */
function urlBase64ToUint8Array(base64: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4)
  const normalized = (base64 + padding).replace(/-/g, "+").replace(/_/g, "/")
  const raw = window.atob(normalized)
  const out = new Uint8Array(new ArrayBuffer(raw.length))
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i)
  return out
}

function isStandalone(): boolean {
  const nav = window.navigator as Navigator & { standalone?: boolean }
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    nav.standalone === true
  )
}

type PushSupport =
  | "unsupported" // no push API in this browser
  | "needs-install" // iOS: push only works once added to home screen
  | "ready" // can ask for permission

function subscribeDisplayMode(callback: () => void): () => void {
  const mql = window.matchMedia("(display-mode: standalone)")
  mql.addEventListener("change", callback)
  return () => mql.removeEventListener("change", callback)
}

function getSupport(): PushSupport {
  const hasApi =
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  if (!hasApi) return "unsupported"
  const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent)
  // Safari only delivers web push to home-screen apps.
  if (isIos && !isStandalone()) return "needs-install"
  return "ready"
}

/**
 * Drives the "get pinged when posts are ready" opt-in. Reports whether push is
 * even possible here (iOS needs the installed app) and exposes subscribe /
 * unsubscribe that sync the subscription to the server. Permission is read live
 * (it only changes in response to the user's own action), not held in state.
 */
export function usePushOptIn() {
  const support = useSyncExternalStore(
    subscribeDisplayMode,
    getSupport,
    () => "unsupported" as PushSupport
  )
  const [busy, setBusy] = useState(false)

  const permission = (): NotificationPermission =>
    typeof Notification !== "undefined" ? Notification.permission : "denied"

  const subscribe = useCallback(async (): Promise<boolean> => {
    const key = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
    if (!key) return false
    setBusy(true)
    try {
      const perm = await Notification.requestPermission()
      if (perm !== "granted") return false

      const reg = await navigator.serviceWorker.ready
      const existing = await reg.pushManager.getSubscription()
      const sub =
        existing ??
        (await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(key),
        }))

      const json = sub.toJSON()
      if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) return false
      const res = await savePushSubscription({
        endpoint: json.endpoint,
        keys: { p256dh: json.keys.p256dh, auth: json.keys.auth },
      })
      return res.success
    } catch {
      return false
    } finally {
      setBusy(false)
    }
  }, [])

  const unsubscribe = useCallback(async () => {
    setBusy(true)
    try {
      const reg = await navigator.serviceWorker.ready
      const sub = await reg.pushManager.getSubscription()
      if (sub) {
        await removePushSubscription(sub.endpoint)
        await sub.unsubscribe()
      }
    } catch {
      // best-effort
    } finally {
      setBusy(false)
    }
  }, [])

  return { support, permission, busy, subscribe, unsubscribe }
}
