import { useEffect, useState } from 'react'
import { useDispatch } from 'react-redux'
import { apiClient } from '../../services/apiClient'
import { fetchBusinesses } from '../admin/adminSlice'
import { formatCurrency } from '../../utils/format'
import Button from '../../components/Button'

export default function ApprovalQueue() {
  const [rows, setRows] = useState(null)
  const [revision, setRevision] = useState(0)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const dispatch = useDispatch()
  useEffect(() => {
    let live = true
    apiClient('/subscriptions/queue').then(data => { if (live) setRows(data) })
      .catch(() => { if (live) setRows(false) })
    return () => { live = false }
  }, [revision])
  async function decide(row, decision) {
    const action = decision === 'approved' ? 'Activate' : 'Decline'
    if (!window.confirm(action + ' ' + row.term + ' Gold for ' + row.name + ' (' + row.prefix + ')? No payment will be collected.')) return
    setBusy(true)
    try {
      await apiClient('/subscriptions/' + row.id + '/decision', { method: 'POST', body: { decision } })
      setMessage(row.name + ' · ' + decision)
      dispatch(fetchBusinesses())
    } catch (error) {
      setMessage(error.message)
    } finally {
      setBusy(false)
      setRevision(n => n + 1)
    }
  }
  return <section className="card mb-6 space-y-4 p-6">
    <header className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="font-display text-3xl">Gold requests</h2>
      <Button variant="secondary" onClick={() => setRevision(n => n + 1)}>Refresh queue</Button>
    </header>
    <p className="text-sm">Pilot terms only. Approval grants time-limited access without charging the café.</p>
    <p role="status">{message}</p>
    {rows === null ? 'Checking requests…' : !rows ? 'Unable to load requests.' : !rows.length ? 'No pending requests.' :
      rows.map(row => <article key={row.id} className="flex flex-wrap items-center justify-between gap-4 border-t border-current/10 pt-4">
        <div className="min-w-0 wrap-anywhere"><strong>{row.name} · {row.prefix}</strong>
          <p className="text-sm">{row.city} · {row.email}</p>
          <p>{row.term} · {formatCurrency(row.amountInr)}</p></div>
        <div className="flex flex-wrap gap-2">
          <Button disabled={busy} onClick={() => decide(row,'approved')}>Approve Gold</Button>
          <Button disabled={busy} variant="secondary" onClick={() => decide(row,'declined')}>Decline</Button>
        </div>
      </article>)}
  </section>
}
