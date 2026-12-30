import { useState } from 'react'
import { Link } from 'react-router-dom'
import Button from '../../components/Button'
import { billingApi } from '../../services/apiClient'
import { money } from '../inventory/costs'
import { AmountFields } from './PaymentDetails'
import { methods, parseAmount } from './payments'

const labels = { cash: 'Drawer', upi: 'UPI net', card: 'Card net' }
const inr = paise => money(paise / 100)
const keys = Object.keys(methods)
const displayTime = value => new Date(value).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' })
function differences(count) {
  return keys.map(key => count.counted[key] - count.expected[key] - (key === 'cash' ? count.opening : 0))
}

function SavedCount({ value }) {
  const delta = differences(value)
  return <div className="space-y-2 rounded-xl bg-cream-100 p-3 text-sm dark:bg-white/10">
    <p><strong>{value.operator}</strong> · {displayTime(value.recorded_at)} IST · Opening {inr(value.opening)}</p>
    <div className="grid gap-2 sm:grid-cols-3 print:grid-cols-3">
      {keys.map((key, i) => <div key={key}>
        <p>{labels[key]} · {inr(value.counted[key])}</p>
        <p className={delta[i] ? 'font-medium text-red-700 dark:text-red-300' : 'opacity-75'}>
          {delta[i] === 0 ? 'Matched' : (delta[i] > 0 ? 'Over ' : 'Short ') + inr(Math.abs(delta[i]))}
        </p>
      </div>)}
    </div>
    {!!value.expected.unknown && <p>Unclassified {inr(value.expected.unknown)}</p>}
    {value.note && <p className="wrap-anywhere">{value.note}</p>}
  </div>
}

export default function Register({ report, refresh }) {
  const { expected, register, counts, day } = report
  const last = counts[0]
  const [openingText, setOpening] = useState(last ? String(last.opening / 100) : '0')
  const [fields, setFields] = useState({})
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const opening = parseAmount(openingText)
  const counted = Object.fromEntries(keys.map(k => [k, parseAmount(fields[k] || '', k !== 'cash')]))
  const valid = opening !== null && keys.every(k => counted[k] !== null)
  const delta = valid && differences({ opening, counted, expected })
  const needsNote = !!expected.unknown || (valid && delta.some(n => n !== 0))
  const stale = last && Object.keys(expected).some(k => expected[k] !== last.expected[k])
  const save = async () => {
    setBusy(true)
    try {
      await billingApi.recordCount({ day, counted, expected, previousId: last?.id ?? null, opening, note })
      refresh()
    } catch (e) {
      setError(e.status && e.status < 500 ? e.message : 'Count unconfirmed. Refresh to check the last saved count.')
      setBusy(false)
    }
  }
  return <section className="card min-w-0 space-y-4 p-5 print:break-inside-avoid print:border print:p-3">
    <header className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="display-title text-2xl">Payment reconciliation</h2>
      <span className="rounded-lg bg-espresso-900 px-3 py-2 text-sm text-white">
        Net movement · {inr(Object.values(expected).reduce((a,b) => a + b, 0))}
      </span>
    </header>
    <p className="text-sm opacity-80">Money recorded on this day, including refunds and voids of earlier sales. Compare with the drawer and payment reports before fees.</p>
    <div className="overflow-x-auto">
      <table className="w-full text-right text-sm tabular">
        <thead><tr>{['Method','Received','Refunds','Voids','Expected'].map(label => <th key={label} className="px-2 py-2 first:text-left">{label}</th>)}</tr></thead>
        <tbody>{Object.entries({ ...methods, unknown: 'Unclassified' }).map(([k,label]) => {
          const row = register[k]
          if (k === 'unknown' && !row.received && !row.voids) return null
          return <tr key={k} className="border-t border-current/10">
            <th scope="row" className="px-2 py-3 text-left">{label}</th>
            {[row.received, row.refunds, row.voids, expected[k]].map((v,i) =>
              <td key={i} className="whitespace-nowrap px-2 py-3 last:font-bold">{inr(v)}</td>)}
          </tr>
        })}</tbody>
      </table>
    </div>
    {!!expected.unknown && <p className="text-sm font-medium">Unclassified transactions are excluded from drawer and terminal expectations. Verify them separately.</p>}
    {last && <>
      <h3 className="font-semibold">Latest count</h3>
      {stale && <p role="alert" className="text-sm font-medium">Payment totals changed after this count. Recount before closing.</p>}
      <SavedCount value={last} />
      {counts.length > 1 && <details className="space-y-2 print:hidden">
        <summary className="cursor-pointer text-sm underline">Previous counts ({counts.length - 1})</summary>
        {counts.slice(1).map(c => <SavedCount key={c.id} value={c} />)}
      </details>}
    </>}
    <fieldset className="space-y-3 border-t border-current/10 pt-4 print:hidden" disabled={busy}>
      <legend className="pr-3 font-semibold">{last ? 'Record another count' : 'Count the drawer and terminals'}</legend>
      <div className="flex flex-wrap items-end gap-4">
        <label className="text-xs">Opening cash (₹)
          <input inputMode="decimal" className="field-input mt-1 block max-w-40" value={openingText} onChange={e => setOpening(e.target.value)} />
        </label>
        {opening !== null && <p className="pb-2 text-sm">Expected drawer <strong>{inr(opening + expected.cash)}</strong></p>}
      </div>
      <AmountFields labels={labels} values={fields} onChange={setFields} />
      <p className="text-xs opacity-80">Enter all three amounts, including zero. Use a minus sign for a net terminal refund.</p>
      {valid && <p className="text-sm font-medium" role="status">{keys.map((k,i) => methods[k] + ' ' +
        (delta[i] ? (delta[i] > 0 ? 'over ' : 'short ') + inr(Math.abs(delta[i])) : 'matched')).join(' · ')}</p>}
      <label className="block text-sm">Closing note {needsNote ? '(required)' : '(optional)'}
        <input className="field-input mt-1 w-full" value={note} maxLength={240} onChange={e => setNote(e.target.value)} />
      </label>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <Button onClick={save} loading={busy} disabled={!valid || (needsNote && !note.trim())}>Save count</Button>
    </fieldset>
    {!!report.refunds.length && <div className="space-y-2 text-sm">
      <h3 className="font-semibold">Refunds recorded this day</h3>
      {report.refunds.map(({ entry, billId }) => <p key={billId + entry.id}>
        <Link to={'/bills?bill=' + billId} className="underline">#{billId.slice(0,8)}</Link> · {inr(entry.amount)} · {displayTime(entry.at)} · {entry.reason}
      </p>)}
    </div>}
  </section>
}
