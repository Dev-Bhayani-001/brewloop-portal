import { useState } from 'react'
import { useDispatch } from 'react-redux'
import Button from '../../components/Button'
import { TextField } from '../../components/Field'
import { portalApi } from '../../services/apiClient'
import { toastShown } from '../ui/uiSlice'
import { fetchPortalData } from './portalThunks'

export default function ClaimCard({ initialCode = '', onClaimed }) {
  const dispatch = useDispatch()
  const [code, setCode] = useState(initialCode)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const clean = code.replace(/[\s-]/g, '').toUpperCase()

  async function claim(event) {
    event.preventDefault()
    if (pending) return
    setPending(true)
    setError('')
    try {
      await portalApi.claimCard(clean)
      setCode('')
      const result = await dispatch(fetchPortalData())
      if (fetchPortalData.rejected.match(result)) {
        setError('Card linked. Reload to refresh your wallet.')
      } else {
        onClaimed?.()
        dispatch(toastShown({ title: 'Café card added to your wallet' }))
      }
    } catch {
      setError('Check the code and your account phone number. Codes expire after 15 minutes.')
    } finally {
      setPending(false)
    }
  }

  return (
    <details open={Boolean(initialCode)} className="card p-5">
      <summary className="cursor-pointer font-semibold hover:underline">Add a café card</summary>
      <form className="mt-4 space-y-3" onSubmit={claim}>
        <p className="text-sm">Use the private code from the counter within 15 minutes. Your mobile number must match the card.</p>
        <TextField label="Card code" autoComplete="off" placeholder="XXXX XXXX XXXX XXXX"
          value={code} onChange={(event) => setCode(event.target.value)} error={error} />
        <Button type="submit" variant="accent" disabled={pending || !/^[A-F0-9]{16}$/.test(clean)}>
          {pending ? 'Adding…' : 'Add to wallet'}
        </Button>
      </form>
    </details>
  )
}
