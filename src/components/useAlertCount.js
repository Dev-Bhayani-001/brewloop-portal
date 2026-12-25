import { useEffect, useState } from 'react'
import { apiClient } from '../services/apiClient'

export function useAlertCount(to, userId) {
  const [count, setCount] = useState(null)
  useEffect(() => {
    if (!to) return
    let controller
    function update() {
      controller?.abort()
      controller = new AbortController()
      const { signal } = controller
      apiClient('/alerts/count', { signal })
        .then(data => { if (!signal.aborted) setCount({ userId, value: data.count }) })
        .catch(() => { if (!signal.aborted) setCount(null) })
    }
    update()
    const timer = setInterval(() => { if (!document.hidden) update() }, 30000)
    window.addEventListener('focus', update)
    window.addEventListener('brewloop-alerts-changed', update)
    return () => {
      controller?.abort()
      clearInterval(timer)
      window.removeEventListener('focus', update)
      window.removeEventListener('brewloop-alerts-changed', update)
    }
  }, [to, userId])
  return count?.userId === userId ? count?.value : null
}
