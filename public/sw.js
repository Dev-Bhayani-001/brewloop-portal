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
// Notification text and destinations stay local. Never display a URL or free text from a push.
const notices = {
  reward: ['Reward unlocked', 'Open your wallet to see what you earned.', '/portal/loyalty'],
  expiry: ['Offer ending soon', 'Check your wallet before the offer ends.', '/portal/loyalty'],
  stock: ['Time to restock', 'An item has reached its reorder level.', '/inventory'],
  urgent: ['Stock running low', 'An item has reached its urgent level.', '/inventory'],
  empty: ['Out of stock', 'Open inventory to see what needs refilling.', '/inventory'],
  security: ['Activity needs review', 'Check your café’s security alerts.', '/alerts'],
  admin: ['Activity needs review', 'Check the platform security alerts.', '/admin/alerts'],
}

self.addEventListener('push', event => {
  let topic
  try { topic = event.data?.json()?.topic } catch { return }
  if (typeof topic !== 'string' || !Object.hasOwn(notices, topic)) return
  const [title, body] = notices[topic]
  event.waitUntil(self.registration.showNotification('BrewLoop · ' + title, {
    body, icon: '/icon-192.png', tag: 'brewloop-' + topic, data: { topic },
  }))
})

self.addEventListener('notificationclick', event => {
  event.notification.close()
  const topic = event.notification.data?.topic
  if (typeof topic !== 'string' || !Object.hasOwn(notices, topic)) return
  const url = new URL(notices[topic][2], self.location.origin).href
  event.waitUntil(self.clients.matchAll({ type: 'window' }).then(tabs => {
    // A different tab may contain an unfinished checkout.
    const tab = tabs.find(client => client.url === url)
    return tab ? tab.focus() : self.clients.openWindow(url)
  }))
})
