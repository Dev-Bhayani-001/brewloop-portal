// Capture the browser's single-use prompt before the login screen or menu mounts.
let pending
let installed = false

export function startPwa() {
  if (!window.isSecureContext || !('serviceWorker' in navigator)) return
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault()
    pending = event
  })
  window.addEventListener('appinstalled', () => {
    installed = true
    pending = undefined
  })
  navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' })
    .catch(error => console.warn('BrewLoop offline screen unavailable', error))
}

export function isInstalled() {
  return installed || navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches
}

export function watchInstall(update) {
  const mode = window.matchMedia('(display-mode: standalone)')
  window.addEventListener('appinstalled', update)
  mode.addEventListener('change', update)
  return () => {
    window.removeEventListener('appinstalled', update)
    mode.removeEventListener('change', update)
  }
}

export async function showInstallPrompt() {
  if (!pending) return false
  const prompt = pending
  pending = undefined
  try {
    await prompt.prompt()
    return true
  } catch {
    return false
  }
}
