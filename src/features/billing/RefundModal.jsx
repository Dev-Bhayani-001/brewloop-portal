import { useState } from 'react'
import { useDispatch } from 'react-redux'
import Modal from '../../components/Modal'
import Button from '../../components/Button'
import { billRefunded } from './billingSlice'
import { billingApi } from '../../services/apiClient'
import { toastShown } from '../ui/uiSlice'
import { fetchCustomerLoyalty } from '../loyalty/loyaltySlice'
import { fetchCustomers } from '../customers/customersSlice'
import { money } from '../inventory/costs'
import { methods, paymentParts, refundable, refundValue } from './payments'
import { AmountFields } from './PaymentDetails'

export default function RefundModal({ bill, onClose, onSaved }) {
  const dispatch = useDispatch()
  const [id] = useState(() => crypto.randomUUID())
  const [qty, setQty] = useState({})
  const [split, setSplit] = useState({})
  const [prepared, setPrepared] = useState(null)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const limits = refundable(bill)
  const available = Object.keys(methods).filter(key => limits[key] > 0)
  const items = bill.lines.filter(l => l.quantity > l.returned)
  const lines = items.filter(l => qty[l.itemId]).map(l => ({ itemId: l.itemId, quantity: qty[l.itemId] }))
  const amount = items.reduce((n, l) => n + refundValue(l, qty[l.itemId] || 0), 0)
  const payments = paymentParts(available.length === 1 ? available[0] : 'split', split, amount)
  const valid = amount > 0 && payments && available.every(k => payments[k] <= limits[k])

  const submit = async () => {
    setBusy(true)
    setError('')
    try {
      const result = await billingApi.refund(bill.id, {
        id, lines, prepared, reason: reason.trim(), payments, expectedBalance: Math.round(bill.total * 100),
      })
      if (!result.bill?.refunds?.some(r => r.id === id)) throw new Error()
      dispatch(billRefunded(result.bill))
      if (bill.customerId) {
        dispatch(fetchCustomerLoyalty(bill.customerId))
        dispatch(fetchCustomers())
      }
      window.dispatchEvent(new Event('brewloop-stock-changed'))
      dispatch(toastShown({ title: 'Refund recorded', description: money(amount / 100) + ' · Return funds separately.' }))
      onSaved()
    } catch (e) {
      setError(e.status && e.status < 500 ? e.message : 'Refund unconfirmed. Refresh the ledger before returning money or trying again.')
    } finally { setBusy(false) }
  }

  return <Modal open onClose={onClose} busy={busy} error={error} title="Refund items"
    description={'#' + bill.id.slice(0, 8) + ' · ' + money(bill.total) + ' remaining'}
    footer={<>
      <Button variant="ghost" onClick={onClose} disabled={busy}>Cancel</Button>
      <Button variant="danger" loading={busy} onClick={submit} disabled={!valid || prepared === null || !reason.trim()}>Record refund</Button>
    </>}>
    <fieldset className="space-y-4 text-sm" disabled={busy}>
      <p>Choose quantities to return. Discounts are shared across the original items. Loyalty updates automatically.</p>
      {items.map(l => <label key={l.id} className="flex items-center justify-between gap-2">
        <span>{l.name}<small className="block opacity-75">{l.quantity - l.returned} available</small></span>
        <input type="number" className="field-input max-w-20" min="0" max={l.quantity - l.returned} step="1"
          aria-label={'Return ' + l.name} value={qty[l.itemId] ?? ''} placeholder="0"
          onChange={e => setQty({ ...qty, [l.itemId]: Math.max(0, Math.min(l.quantity - l.returned, Math.floor(Number(e.target.value)))) })} />
      </label>)}
      <div className="rounded-xl bg-espresso-900 p-4 text-white" aria-live="polite">
        <p className="flex justify-between font-medium"><span>Refund {available.length === 1 && '· ' + methods[available[0]]}</span><strong>{money(amount / 100)}</strong></p>
        <p className="mt-1 text-xs">New bill total {money(bill.total - amount / 100)}</p>
      </div>
      {available.length > 1 && <>
        <AmountFields values={split} onChange={setSplit} limits={limits} />
        {!valid && amount > 0 && <p role="status">Match the refund total within each original method’s balance.</p>}
      </>}
      <div className="space-y-2">
        <p className="font-semibold">Were these items prepared?</p>
        {[false, true].map(made => <label key={String(made)} className="flex items-center gap-2">
          <input type="radio" name="made" checked={prepared === made} onChange={() => setPrepared(made)} />
          {made ? 'Yes, keep ingredients consumed' : 'No, return ingredients to stock'}
        </label>)}
      </div>
      <label className="block">Reason for refund
        <input className="field-input mt-1 w-full" required maxLength={240} value={reason} onChange={e => setReason(e.target.value)} />
      </label>
      <p className="text-xs opacity-80">This records a refund. Return funds separately through the original payment methods.</p>
    </fieldset>
  </Modal>
}
