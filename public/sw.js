// Keep only the public recovery screen. Never store a visited URL, bill or API response.
const offlineCache = 'brewloop-offline-v1'
const offlinePage = '/offline.html'

self.addEventListener('install', event => {
  event.waitUntil(caches.open(offlineCache).then(cache =>
    cache.add(new Request(offlinePage, { cache: 'reload', credentials: 'omit', redirect: 'error' }))
  ))
})

self.addEventListener('activate', event => {
  event.waitUntil(self.clients.claim())
})

self.addEventListener('fetch', event => {
  const { request } = event
  if (request.method !== 'GET' || request.mode !== 'navigate') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin || /^\/api(?:\/|$)/i.test(url.pathname)) return

  event.respondWith(fetch(request).catch(async () => {
    const page = await caches.match(offlinePage, { cacheName: offlineCache })
    return page || new Response('BrewLoop is offline. Reconnect and refresh to continue.', {
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    })
  }))
})
