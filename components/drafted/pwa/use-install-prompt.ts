"use client"

import { useCallback, useSyncExternalStore } from "react"

/**
 * The non-standard install event Chromium fires when the app is installable.
 * Not in lib.dom yet, so we type it narrowly rather than reach for `any`.
 */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>
}

type InstallState =
  | "idle" // not yet installable, nothing to show
  | "available" // Chromium gave us a prompt event we can fire
  | "ios-hint" // iOS Safari: no programmatic install, show the manual steps
  | "installed" // already running as an installed app
  | "dismissed" // user closed the prompt recently

const DISMISS_KEY = "drafted_install_dismissed"
const RESURFACE_AFTER_MS = 14 * 24 * 60 * 60 * 1000 // 14 days

// Module-level store: a single source of truth the hook subscribes to. Keeping
// the deferred event here (not in React state) avoids re-render churn and keeps
// the snapshot a stable primitive string.
let deferredPrompt: BeforeInstallPromptEvent | null = null
let installed = false
const listeners = new Set<() => void>()

function emit() {
  for (const l of listeners) l()
}

function isStandalone(): boolean {
  const nav = window.navigator as Navigator & { standalone?: boolean }
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    nav.standalone === true
  )
}

function isIosSafari(): boolean {
  const ua = window.navigator.userAgent
  const isIos = /iphone|ipad|ipod/i.test(ua)
  // Exclude in-app browsers (Chrome/Firefox on iOS) which can't add to home screen.
  const isSafari = /safari/i.test(ua) && !/crios|fxios/i.test(ua)
  return isIos && isSafari
}

function recentlyDismissed(): boolean {
  const raw = window.localStorage.getItem(DISMISS_KEY)
  if (!raw) return false
  const at = Number(raw)
  if (!Number.isFinite(at)) return false
  return Date.now() - at < RESURFACE_AFTER_MS
}

function subscribe(callback: () => void): () => void {
  listeners.add(callback)
  const onBeforeInstall = (e: Event) => {
    e.preventDefault()
    deferredPrompt = e as BeforeInstallPromptEvent
    emit()
  }
  const onInstalled = () => {
    installed = true
    deferredPrompt = null
    emit()
  }
  window.addEventListener("beforeinstallprompt", onBeforeInstall)
  window.addEventListener("appinstalled", onInstalled)
  return () => {
    listeners.delete(callback)
    window.removeEventListener("beforeinstallprompt", onBeforeInstall)
    window.removeEventListener("appinstalled", onInstalled)
  }
}

function getSnapshot(): InstallState {
  if (installed || isStandalone()) return "installed"
  if (recentlyDismissed()) return "dismissed"
  if (deferredPrompt) return "available"
  if (isIosSafari()) return "ios-hint"
  return "idle"
}

/**
 * Tells the install UI whether — and how — to offer "add to home screen".
 * Backed by a module store via useSyncExternalStore, so it renders "idle" on
 * the server and reconciles on the client without a hydration mismatch.
 */
export function useInstallPrompt() {
  const state = useSyncExternalStore(subscribe, getSnapshot, () => "idle")

  const promptInstall = useCallback(async () => {
    if (!deferredPrompt) return
    await deferredPrompt.prompt()
    const { outcome } = await deferredPrompt.userChoice
    deferredPrompt = null
    if (outcome === "accepted") installed = true
    emit()
  }, [])

  const dismiss = useCallback(() => {
    window.localStorage.setItem(DISMISS_KEY, String(Date.now()))
    emit()
  }, [])

  return { state, promptInstall, dismiss }
}
