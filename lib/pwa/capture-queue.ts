"use client"

/**
 * Tiny IndexedDB queue for thoughts captured while offline. The service worker
 * reads the SAME database (see public/sw.js) to replay them on reconnect, so the
 * names here are a contract — change them in both places or not at all.
 */
const DB_NAME = "drafted-capture-queue"
const STORE = "queue"
const DB_VERSION = 1

export type QueuedCapture = {
  id: string
  rawText: string
  source: "voice" | "text"
  createdAt: number
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: "id" })
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

export async function enqueueCapture(
  item: Omit<QueuedCapture, "id" | "createdAt">
): Promise<void> {
  const db = await openDb()
  const record: QueuedCapture = {
    ...item,
    id: crypto.randomUUID(),
    createdAt: Date.now(),
  }
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite")
    tx.objectStore(STORE).put(record)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
  db.close()
}

export async function allQueued(): Promise<QueuedCapture[]> {
  const db = await openDb()
  const items = await new Promise<QueuedCapture[]>((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly")
    const req = tx.objectStore(STORE).getAll()
    req.onsuccess = () => resolve(req.result as QueuedCapture[])
    req.onerror = () => reject(req.error)
  })
  db.close()
  return items
}

export async function removeQueued(id: string): Promise<void> {
  const db = await openDb()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite")
    tx.objectStore(STORE).delete(id)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
  db.close()
}
