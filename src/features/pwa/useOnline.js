import { useSyncExternalStore } from 'react'

function subscribe(update) {
  window.addEventListener('online', update)
  window.addEventListener('offline', update)
  return () => {
    window.removeEventListener('online', update)
    window.removeEventListener('offline', update)
  }
}

export const useOnline = () => useSyncExternalStore(subscribe, () => navigator.onLine)
