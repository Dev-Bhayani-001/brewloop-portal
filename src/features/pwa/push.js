const marker = 'brewloop-push-owner'

export async function readPush(post) {
  if (!window.isSecureContext || !('serviceWorker' in navigator) || !window.PushManager || !window.Notification) {
    return { help: 'This browser doesn’t support push here. On iPhone or iPad, use Safari to add BrewLoop to your Home Screen, then open it from there. On other devices, try Chrome or Edge over HTTPS.' }
  }
  const registration = await navigator.serviceWorker.getRegistration()
  if (!registration?.active) throw new Error('BrewLoop is still starting. Refresh the page and try again.')
  const sub = await registration.pushManager.getSubscription()
  const status = await post('status', sub ? { endpoint: sub.endpoint } : {})
  if (!status.publicKey && !status.topics.length) return { help: 'Push notifications haven’t been enabled on this server yet.' }
  return { ...status, registration, sub }
}

const blocked = 'Notifications are blocked. Allow notifications for BrewLoop in your browser or device settings, then try again.'

export async function savePush(settings, topics, post) {
  const { registration, publicKey, sub } = settings
  if (!topics.length) {
    if (sub) {
      await post('unsubscribe', { endpoint: sub.endpoint })
      await sub.unsubscribe().catch(() => {})
    }
    return
  }
  // Keep the permission request in the Save button's user gesture.
  if (Notification.permission === 'denied') throw new Error(blocked)
  if (Notification.permission !== 'granted') {
    const result = await Notification.requestPermission()
    if (result !== 'granted') throw new Error(result === 'denied' ? blocked : 'Permission skipped. Allow notifications to turn these alerts on.')
  }
  const key = Uint8Array.from(atob(publicKey.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0))
  const oldKey = sub?.options?.applicationServerKey
  const replace = oldKey && String(new Uint8Array(oldKey)) !== String(key)
  if (replace) await sub.unsubscribe()
  const device = sub && !replace ? sub : await registration.pushManager.subscribe({
    userVisibleOnly: true, applicationServerKey: key,
  })
  try {
    await post('subscribe', { endpoint: device.endpoint, keys: device.toJSON().keys, topics })
  } catch (error) {
    if (device !== sub) await device.unsubscribe().catch(() => {})
    throw error
  }
  // Only the tab that enabled these alerts should disconnect this browser on offline logout.
  const owner = crypto.randomUUID()
  sessionStorage.setItem(marker, owner)
  localStorage.setItem(marker, owner)
}

export async function releasePush() {
  const owner = sessionStorage.getItem(marker)
  sessionStorage.removeItem(marker)
  if (!owner || owner !== localStorage.getItem(marker)) return
  const registration = await navigator.serviceWorker.getRegistration()
  const device = await registration?.pushManager.getSubscription()
  if (owner !== localStorage.getItem(marker)) return
  localStorage.removeItem(marker)
  await device?.unsubscribe()
  for (const notice of await registration?.getNotifications() || []) notice.close()
}
