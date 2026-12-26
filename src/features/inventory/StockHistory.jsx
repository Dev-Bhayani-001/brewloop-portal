import { useEffect, useState } from 'react'
import Button from '../../components/Button'
import Modal from '../../components/Modal'
import { apiClient } from '../../services/apiClient'
import { formatDateTime, formatNumber } from '../../utils/format'
import { unitPrice } from './costs'
import { actions } from './stock'

export default function StockHistory({ item, close }) {
  const [before, setBefore] = useState(null)
  const [result, setResult] = useState(null)
  const page = result?.before === before ? result : null
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    apiClient('/inventory/' + item.id + '/movements' + (before ? '?before=' + before : ''), { signal })
      .then(data => { if (!signal.aborted) setResult({ before, ...data }) })
      .catch(() => { if (!signal.aborted) setResult({ before, error: true }) })
    return () => controller.abort()
  }, [item.id, before])

  return <Modal open onClose={close} title="Stock history" description={<span className="wrap-anywhere">{item.name}</span>}
    footer={<>
      <Button variant="ghost" to={'/activity?resource=inventory&q=' + item.id}>Audit trail</Button>
      {before && <Button variant="secondary" onClick={() => setBefore(null)}>Newest</Button>}
      {page?.next && <Button onClick={() => setBefore(page.next)}>Older changes</Button>}
    </>}>
    {!page ? <p role="status">Loading history…</p> : page.error ?
      <p role="alert">History unavailable. Reopen this item to try again.</p> :
      <ol key={before} className="divide-y divide-current/10 text-sm">
        {page.items.map(row => <li key={row.version} className="space-y-1 py-3">
          <div className="flex flex-wrap justify-between gap-2">
            <strong>{actions[row.kind]}</strong>
            <span className="tabular">{formatNumber(row.previous)} → {formatNumber(row.balance)} {item.unit}</span>
          </div>
          <p className="text-xs opacity-75">{row.actor} · {formatDateTime(row.at)}</p>
          {row.totalInr != null && <p>Paid ₹{row.totalInr.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>}
          {row.unitCost != null && <p>Unit cost set to {unitPrice(row.unitCost, item.unit)}</p>}
          {row.supplier && <p className="wrap-anywhere">Supplier · {row.supplier}</p>}
          {row.billId && <Button variant="ghost" size="sm" to={'/bills?bill=' + row.billId}>View bill · {row.billId.slice(0, 8)}</Button>}
          {row.note && <p className="wrap-anywhere">{row.note}</p>}
        </li>)}
      </ol>}
  </Modal>
}
