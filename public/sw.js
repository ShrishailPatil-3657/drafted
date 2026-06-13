// Hand-rolled service worker. Keeps Drafted installable, delivers push
// notifications, and replays thoughts captured offline. No caching/offline shell
// by design — the network is still the source of truth.
self.addEventListener("install", () => self.skipWaiting())

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim())
})

self.addEventListener("fetch", () => {
  // Pass-through: let the browser handle the request normally.
})

// --- Push notifications -----------------------------------------------------

self.addEventListener("push", (event) => {
  let payload = {}
  try {
    payload = event.data ? event.data.json() : {}
  } catch {
    payload = {}
  }
  const title = payload.title || "Drafted"
  const options = {
    body: payload.body || "",
    icon: "/icons/icon-192.png",
    badge: "/icons/icon-192.png",
    data: { url: payload.url || "/dashboard" },
  }
  event.waitUntil(self.registration.showNotification(title, options))
})

self.addEventListener("notificationclick", (event) => {
  event.notification.close()
  const url = (event.notification.data && event.notification.data.url) || "/dashboard"
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        // Focus an existing tab if we have one open.
        if ("focus" in client) {
          client.navigate(url).catch(() => {})
          return client.focus()
        }
      }
      return self.clients.openWindow(url)
    })
  )
})

// --- Offline capture replay -------------------------------------------------
// Mirrors lib/pwa/capture-queue.ts — keep the DB/store names in sync.

const QUEUE_DB = "drafted-capture-queue"
const QUEUE_STORE = "queue"

function openQueueDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(QUEUE_DB, 1)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(QUEUE_STORE)) {
        db.createObjectStore(QUEUE_STORE, { keyPath: "id" })
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

function readQueue(db) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(QUEUE_STORE, "readonly")
    const req = tx.objectStore(QUEUE_STORE).getAll()
    req.onsuccess = () => resolve(req.result || [])
    req.onerror = () => reject(req.error)
  })
}

function deleteQueued(db, id) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(QUEUE_STORE, "readwrite")
    tx.objectStore(QUEUE_STORE).delete(id)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}

async function drainCaptureQueue() {
  const db = await openQueueDb()
  const items = await readQueue(db)
  for (const item of items) {
    try {
      const res = await fetch("/api/capture", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ rawText: item.rawText, source: item.source }),
      })
      // Drop on success OR on a permanent rejection (e.g. usage limit) so we
      // don't loop forever; transient/network failures keep the item queued.
      if (res.ok || res.status === 422 || res.status === 400) {
        await deleteQueued(db, item.id)
      }
    } catch {
      // Still offline — leave it queued for the next sync/online event.
    }
  }
  db.close()
}

self.addEventListener("sync", (event) => {
  if (event.tag === "capture-sync") {
    event.waitUntil(drainCaptureQueue())
  }
})

// Lets the page nudge a drain (fallback where Background Sync is unavailable).
self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "drain-captures") {
    event.waitUntil(drainCaptureQueue())
  }
})
