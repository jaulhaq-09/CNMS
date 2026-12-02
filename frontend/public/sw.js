// CNMS - Service Worker Uninstaller / Handler
// Automatically unregisters any leftover service workers from previous projects on localhost:5173
// and safely handles any intercepted requests without throwing on chrome-extension or unsupported schemes.

self.addEventListener('install', (event) => {
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      // Clear any caches created on localhost
      if (typeof caches !== 'undefined') {
        const cacheNames = await caches.keys()
        await Promise.all(cacheNames.map((name) => caches.delete(name)))
      }
      // Unregister this service worker
      if (self.registration) {
        await self.registration.unregister()
      }
      // Release control of all clients
      if (self.clients && self.clients.claim) {
        await self.clients.claim()
      }
    })()
  )
})

self.addEventListener('fetch', (event) => {
  // Never intercept or cache non-HTTP/HTTPS schemes (e.g., chrome-extension://, ws://)
  if (!event.request || !event.request.url || !event.request.url.startsWith('http')) {
    return
  }
  // Allow all network requests to pass through cleanly
  event.respondWith(fetch(event.request).catch(() => new Response(null, { status: 503 })))
})
