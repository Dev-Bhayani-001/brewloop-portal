import { money } from '../inventory/costs'
import { methods } from './payments'

function breakdown(parts) {
  if (!parts) return 'Payment method unclassified'
  return Object.entries(methods).filter(([key]) => parts[key] > 0)
    .map(([key, label]) => label + ' ' + money(parts[key] / 100)).join(' · ') || 'No payment due'
}

export default function PaymentDetails({ bill }) {
  return <div className="my-2 space-y-1 text-xs">
    <p>{breakdown(bill.payments)}</p>
    {bill.refunds?.map((r, i) => <p key={i}>
      Refunded {money(r.amount / 100)} · {breakdown(r.payments)} · {new Date(r.at).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' })}
    </p>)}
  </div>
}

export function AmountFields({ values, onChange, limits, labels = methods }) {
  return <div className="grid grid-cols-3 gap-2">
    {Object.entries(labels).map(([key, label]) => <label key={key} className="min-w-0 space-y-1 text-xs">
      <span>{label} (₹)</span>
      <input aria-label={label + ' (₹)'} className="field-input w-full min-w-0 tabular" inputMode="decimal" placeholder="0.00"
        value={values[key] ?? ''} disabled={limits?.[key] === 0}
        onChange={event => onChange({ ...values, [key]: event.target.value })} />
      {limits && <span className="block">Max {money(limits[key] / 100)}</span>}
    </label>)}
  </div>
}
