import { useState } from 'react'
import { useDispatch } from 'react-redux'
import { Printer } from 'lucide-react'
import Button from '../../components/Button'
import { apiClient } from '../../services/apiClient'
import { toastShown } from '../ui/uiSlice'

export default function PrintCardButton({ customerId }) {
  const [busy, setBusy] = useState(false)
  const dispatch = useDispatch()
  async function print() {
    setBusy(true)
    try {
      await apiClient('/customers/' + customerId + '/print', { method: 'POST' })
      window.print()
    } catch {
      dispatch(toastShown({ tone: 'error', title: 'Print unavailable', description: 'Reopen the card and try again.' }))
    } finally {
      setBusy(false)
    }
  }
  return <Button variant="secondary" icon={Printer} loading={busy} onClick={print}>Print</Button>
}
