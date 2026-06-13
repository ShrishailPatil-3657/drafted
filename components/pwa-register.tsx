"use client"

import { useEffect } from "react"

/** Registers the service worker so Drafted is installable to the home screen. */
export function PwaRegister() {
  useEffect(() => {
    if (typeof window === "undefined") return
    if (!("serviceWorker" in navigator)) return
    if (process.env.NODE_ENV !== "production") return
    const register = () => {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Non-fatal: the app works fine without the SW; install just won't offer.
      })
    }
    // Fallback for browsers without Background Sync (Safari): when the network
    // returns, nudge the SW to replay any thoughts captured offline.
    const drain = () => {
      navigator.serviceWorker.ready
        .then((reg) => reg.active?.postMessage({ type: "drain-captures" }))
        .catch(() => {})
    }
    window.addEventListener("load", register)
    window.addEventListener("online", drain)
    return () => {
      window.removeEventListener("load", register)
      window.removeEventListener("online", drain)
    }
  }, [])

  return null
}
