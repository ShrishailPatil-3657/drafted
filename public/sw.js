// Minimal service worker — its presence (with a fetch handler) makes Drafted
// installable as a PWA. We intentionally pass through to the network; offline
// support isn't a goal for the MVP, fast install-to-home-screen is.
self.addEventListener("install", () => self.skipWaiting())

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim())
})

self.addEventListener("fetch", () => {
  // Pass-through: let the browser handle the request normally.
})
