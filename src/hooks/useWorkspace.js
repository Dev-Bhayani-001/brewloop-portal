import { useEffect, useState } from 'react'
import { useDispatch } from 'react-redux'

// Keep navigation available during first load. Preserve the last complete view on refresh.
export default function useWorkspace(loaders, refreshOnFocus = false) {
  const dispatch = useDispatch()
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    let pending = false
    const load = async () => {
      if (pending) return
      pending = true
      const results = await Promise.all(loaders.map(loader => dispatch(loader())))
      pending = false
      if (!active) return
      const success = results.every(result => result.meta.requestStatus === 'fulfilled')
      setFailed(!success)
      if (success) setReady(true)
    }
    load()
    if (refreshOnFocus) window.addEventListener('focus', load)
    return () => {
      active = false
      window.removeEventListener('focus', load)
    }
  }, [dispatch, loaders, refreshOnFocus, attempt])

  return {
    ready,
    failed,
    retry: () => {
      setFailed(false)
      setAttempt(value => value + 1)
    },
  }
}
