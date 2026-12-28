import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'

const read = file => readFile(new URL('../public/' + file, import.meta.url))
const origin = 'https://example.test'

test('installed launches start at role-aware sign-in without a claim code or customer ID', async () => {
  const manifest = JSON.parse(await read('manifest.webmanifest'))
  assert.equal(manifest.start_url, '/login')
  assert.equal(manifest.scope, '/')
  assert.equal(manifest.display, 'standalone')
  assert.ok(manifest.icons.some(i => i.purpose === 'maskable'))
  for (const size of [192, 512]) {
    assert.ok(manifest.icons.some(i => !i.purpose && i.sizes === size + 'x' + size))
  }
  for (const { src, sizes } of [...manifest.icons, { src: '/icon-180.png', sizes: '180x180' }]) {
    const png = await read(src.slice(1))
    assert.equal(png.toString('ascii', 1, 4), 'PNG')
    assert.equal(png.readUInt32BE(16) + 'x' + png.readUInt32BE(20), sizes)
  }
})

async function worker() {
  const handlers = {}
  const cached = []
  const fallback = new Response(await read('offline.html'))
  const self = { addEventListener: (type, fn) => { handlers[type] = fn }, location: { origin } }
  const caches = {
    open: async () => ({ add: async request => cached.push(request.url) }),
    match: async path => cached.includes(origin + path) ? fallback : undefined,
  }
  class TestRequest extends Request {
    constructor(path, options) { super(new URL(path, origin), options) }
  }
  runInNewContext(String(await read('sw.js')), {
    self, URL, Request: TestRequest, Response, caches,
    fetch: async request => {
      if (request.failure) throw new Error('No connection')
      return request.response
    },
  })
  let installing
  handlers.install({ waitUntil: promise => { installing = promise } })
  await installing
  const visit = (path, options) => {
    let result
    handlers.fetch({
      request: { url: new URL(path, origin).href, mode: 'navigate', method: 'GET', ...options },
      respondWith: promise => { result = promise },
    })
    return result
  }
  return { cached, visit, handlers, self }
}

test('the worker leaves APIs, mutations, scripts and other origins alone', async () => {
  const { visit } = await worker()
  for (const path of ['/api', '/api/v1/customers?query=private', 'https://other.test/']) {
    assert.equal(visit(path), undefined)
  }
  assert.equal(visit('/bills', { method: 'POST' }), undefined)
  assert.equal(visit('/assets/index.js', { mode: 'same-origin' }), undefined)
})

test('network errors show only a static recovery page and HTTP errors pass through', async () => {
  const { cached, visit } = await worker()
  for (const status of [200, 401, 503]) {
    const response = new Response('Live result', { status })
    assert.equal(await visit('/portal/bills', { response }), response)
  }
  const offline = await visit('/join?customer=private#secret', { failure: true })
  const content = await offline.text()
  assert.match(content, /You’re offline/)
  assert.doesNotMatch(content, /private|secret/)
  assert.deepEqual(cached, [origin + '/offline.html'])
})

test('only a user action opens a native prompt, once per event', async t => {
  const target = new EventTarget()
  const browser = { isSecureContext: true, matchMedia: () => ({ matches: false }) }
  const saved = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
  globalThis.window = Object.assign(target, browser)
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true, value: { serviceWorker: { register: async path => assert.equal(path, '/sw.js') } },
  })
  t.after(() => {
    delete globalThis.window
    if (saved) Object.defineProperty(globalThis, 'navigator', saved)
    else delete globalThis.navigator
  })
  const { startPwa, showInstallPrompt, isInstalled } = await import('../src/features/pwa/install.js')
  startPwa()
  let calls = 0
  const event = new Event('beforeinstallprompt', { cancelable: true })
  event.prompt = async () => { calls++ }
  target.dispatchEvent(event)
  assert.equal(calls, 0)
  assert.equal(event.defaultPrevented, true)
  assert.equal(await showInstallPrompt(), true)
  assert.equal(await showInstallPrompt(), false)
  assert.equal(calls, 1)
  target.dispatchEvent(new Event('appinstalled'))
  assert.equal(isInstalled(), true)
})

test('push content and click destinations are fixed, preserving a checkout tab', async () => {
  const { handlers, self } = await worker()
  const notices = []
  const opened = []
  self.registration = { showNotification: async (title, data) => notices.push({ title, ...data }) }
  self.clients = {
    matchAll: async () => [{ url: origin + '/new-bill' }, { url: origin + '/alerts', focus: () => opened.push('focused') }],
    openWindow: url => opened.push(url),
  }
  let done
  const waitUntil = promise => { done = promise }
  const push = async topic => {
    handlers.push({ data: { json: () => ({ topic, text: 'private', url: 'https://example.org/' }) }, waitUntil })
    await done
  }
  const click = async data => {
    handlers.notificationclick({ notification: { data, close() {} }, waitUntil })
    await done
  }
  for (const topic of ['__proto__', 'toString', 'other', ['security'], null]) {
    await push(topic)
    await click({ topic })
  }
  handlers.push({ data: { json: () => JSON.parse('invalid') }, waitUntil })
  assert.equal(notices.length + opened.length, 0)
  for (const [topic, route] of Object.entries({
    reward: '/portal/loyalty', expiry: '/portal/loyalty', stock: '/inventory',
    urgent: '/inventory', empty: '/inventory', admin: '/admin/alerts', security: 'focused',
  })) {
    await push(topic)
    const notice = notices.pop()
    assert.equal(notice.data.topic, topic)
    assert.doesNotMatch(JSON.stringify(notice), /private|example.org/)
    await click(notice.data)
    assert.equal(opened.pop(), route === 'focused' ? route : origin + route)
  }
})
