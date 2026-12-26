import { useEffect, useState } from 'react'
import { RotateCcw } from 'lucide-react'
import Button from '../../components/Button'
import { billingApi } from '../../services/apiClient'
import { formatCurrency } from '../../utils/format'
import { repeatLines } from './quickOrder'

export default function RepeatOrder({ customerId, items, categories, onRepeat }) {
  const [last, setLast] = useState(null)
  useEffect(() => {
    let current = true
    billingApi.getBills({ customerId, limit: 1, filter: 'active' })
      .then(data => { if (current) setLast(data.items[0] || null) })
      .catch(() => { if (current) setLast(false) })
    return () => { current = false }
  }, [customerId])

  if (last === false) return <p className="text-sm">Couldn’t load the last order. Choose items below.</p>
  if (!last || last.customerId !== customerId) return null
  const lines = repeatLines(last, items, categories)
  if (!lines) return <p className="text-sm">The last order includes unavailable items. Choose from the current menu.</p>
  const subtotal = lines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0)
  return <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-tint-sage p-4">
    <div className="min-w-0 flex-1 basis-48">
      <p className="eyebrow">Last order · current prices</p>
      <p className="mt-1 text-sm font-medium wrap-anywhere">{lines.map(line => line.quantity + ' × ' + line.name).join(' · ')}</p>
    </div>
    <Button size="sm" icon={RotateCcw} onClick={() => onRepeat(lines)}>Repeat · {formatCurrency(subtotal)}</Button>
  </div>
}
