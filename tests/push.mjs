import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readPush, releasePush, savePush } from '../src/features/pwa/push.js'

test('permission follows a user choice, failed saves clean up and logout respects browser ownership', async t => {
  const calls = []
  const subscription = {
    endpoint: 'https://push.example.test/abc',
    toJSON: () => ({ keys: { auth: 'auth', p256dh: 'pub' }, expirationTime: null }),
    unsubscribe: async () => calls.push('unsubscribed'),
  }
  const registration = {
    active: true,
    pushManager: {
      getSubscription: async () => null,
      subscribe: async options => {
        assert.equal(options.userVisibleOnly, true)
        assert.deepEqual([...options.applicationServerKey], [1, 2, 3])
        calls.push('subscribed')
        return subscription
      },
    },
    getNotifications: async () => [{ close: () => calls.push('closed') }],
  }
  const storage = () => {
    const map = new Map()
    return { setItem: map.set.bind(map), getItem: map.get.bind(map), removeItem: map.delete.bind(map) }
  }
  const permission = { permission: 'default', requestPermission: async () => { calls.push('prompt'); return 'default' } }
  const env = {
    navigator: { serviceWorker: { getRegistration: async () => registration } },
    window: { isSecureContext: true, PushManager: {}, Notification: permission },
    Notification: permission, sessionStorage: storage(), localStorage: storage(),
  }
  for (const [name, value] of Object.entries(env)) {
    const old = Object.getOwnPropertyDescriptor(globalThis, name)
    Object.defineProperty(globalThis, name, { configurable: true, value })
    t.after(() => old ? Object.defineProperty(globalThis, name, old) : delete globalThis[name])
  }
  const post = async (action, body) => {
    calls.push([action, body])
    return { publicKey: 'AQID', topics: [], choices: ['reward', 'expiry'] }
  }
  const settings = await readPush(post)
  assert.deepEqual(calls.splice(0), [['status', {}]])
  await assert.rejects(savePush(settings, ['reward'], post), /skipped/)
  permission.permission = 'denied'
  await assert.rejects(savePush(settings, ['reward'], post), /blocked/)
  assert.deepEqual(calls.splice(0), ['prompt'])
  permission.permission = 'granted'
  await assert.rejects(savePush(settings, ['reward'], async () => { throw new Error('Offline') }), /Offline/)
  assert.deepEqual(calls.splice(0), ['subscribed', 'unsubscribed'])
  await savePush(settings, ['reward'], post)
  const { endpoint } = subscription
  assert.deepEqual(calls.splice(0), ['subscribed', ['subscribe', { endpoint, topics: ['reward'], keys: subscription.toJSON().keys }]])
  registration.pushManager.getSubscription = async () => subscription
  await releasePush()
  await releasePush()
  assert.deepEqual(calls.splice(0), ['unsubscribed', 'closed'])
  await savePush({ ...settings, sub: subscription }, [], post)
  assert.deepEqual(calls.splice(0), [['unsubscribe', { endpoint }], 'unsubscribed'])
  window.isSecureContext = false
  assert.match((await readPush(post)).help, /HTTPS/)
})
