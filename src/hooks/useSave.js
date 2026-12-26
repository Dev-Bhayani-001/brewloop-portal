import { useRef, useState } from 'react'

// Keep failed edits in the form and block repeat submissions while the request is in flight.
export default function useSave() {
  const pending = useRef(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  const run = async (save) => {
    if (pending.current) return
    pending.current = true
    setSaving(true)
    setError(null)
    try {
      await save()
    } catch (failure) {
      setError(failure?.message || String(failure || 'Could not save. Please try again.'))
    } finally {
      pending.current = false
      setSaving(false)
    }
  }
  return { saving, error, run }
}
