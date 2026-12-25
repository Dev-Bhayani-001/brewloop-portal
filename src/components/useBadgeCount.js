import { useEffect, useState } from 'react'
import { apiClient } from '../services/apiClient'

export function useBadgeCount(endpoint, userId, changedEvent) {
  const [count, setCount] = useState(null)
  useEffect(() => {
    if (!endpoint) return
    let controller
    function update() {
      controller?.abort()
      controller = new AbortController()
      const { signal } = controller
      apiClient(endpoint, { signal })
        .then(data => { if (!signal.aborted) setCount({ userId, value: data.count }) })
        .catch(() => { if (!signal.aborted) setCount(null) })
    }
    update()
    const timer = setInterval(() => { if (!document.hidden) update() }, 30000)
    window.addEventListener('focus', update)
    window.addEventListener(changedEvent, update)
    return () => {
      controller?.abort()
      clearInterval(timer)
      window.removeEventListener('focus', update)
      window.removeEventListener(changedEvent, update)
    }
  }, [endpoint, userId, changedEvent])
  return count?.userId === userId ? count?.value : null
}
