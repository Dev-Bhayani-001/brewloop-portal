import { useState } from 'react'
import { useDispatch } from 'react-redux'
import Button from '../../components/Button'
import Modal from '../../components/Modal'
import { TextField, SelectField } from '../../components/Field'
import { apiClient } from '../../services/apiClient'
import { formatNumber } from '../../utils/format'
import { toastShown } from '../ui/uiSlice'
import { unitPrice } from './costs'
import { actions, balanceAfter, units } from './stock'

export default function StockDialog({ item, mode, supplier, close, saved }) {
  const dispatch = useDispatch()
  const [unit, setUnit] = useState(item?.unit || 'kg')
  const [kind, setKind] = useState(mode)
  const [amount, setAmount] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const opening = kind === 'opening'
  const editing = kind === 'edit'
  const movement = ['purchase', 'usage', 'waste', 'count'].includes(kind)
  const reason = kind === 'waste' || kind === 'count'
  const step = unit === 'pcs' ? 1 : 0.001
  const number = { type: 'number', required: true, step, min: 0, max: 999999999.999 }
  const after = movement && amount !== '' ? balanceAfter(kind, item.balance, Number(amount)) : null

  async function submit(event) {
    event.preventDefault()
    if (busy) return
    const data = Object.fromEntries(new FormData(event.currentTarget))
    if (!data.supplier?.trim()) delete data.supplier
    if (!data.unitCost) delete data.unitCost
    for (const key of ['unitCost','opening','minimum','critical','quantity','totalInr']) {
      if (key in data) data[key] = Number(data[key])
    }
    if (data.name !== undefined && !data.name.trim()) return setError('Enter an item name.')
    if (data.critical > 0 && data.critical >= data.minimum) return setError('Set the urgent level below the reorder level.')
    if (reason && !data.note?.trim()) return setError('Add a reason for this change.')
    setBusy(true)
    setError('')
    try {
      const result = await apiClient(opening ? '/inventory' : '/inventory/' + item.id + '/movements', {
        method: 'POST', body: opening ? data : { ...data, kind, version: item.version },
      })
      dispatch(toastShown({ title: result.name, description: actions[kind] + ' saved · ' + formatNumber(result.balance) + ' ' + result.unit + ' on hand' }))
      saved(kind)
    } catch (err) {
      setError(err.code === 'VALIDATION_ERROR' ? 'Check the quantities and the selected unit.' :
        err.status ? err.message : 'Unable to confirm this change. Close and refresh before retrying.')
      setBusy(false)
    }
  }

  return <Modal open onClose={close} title={opening ? 'Add stock item' : <span className="wrap-anywhere">{item.name}</span>}
    description={opening ? 'Choose the unit you’ll use for all future changes.' :
      formatNumber(item.balance) + ' ' + unit + ' on hand · Reorder at ' + formatNumber(item.minimum) + ' ' + unit}
    footer={<>
      <Button variant="secondary" onClick={close} disabled={busy}>Cancel</Button>
      <Button type="submit" form="stock-form" loading={busy} disabled={after < 0}
        variant={kind === 'archive' ? 'danger' : 'primary'}>
        {opening ? 'Add item' : editing ? 'Save changes' : movement ? 'Save stock change' : actions[kind] + ' item'}
      </Button>
    </>}>
    <form id="stock-form" className="grid gap-4" onSubmit={submit}>
      {(opening || editing) && <>
        <TextField name="name" label="Item name" placeholder="e.g. House blend beans" defaultValue={item?.name} required maxLength={80} />
        {opening && <SelectField label="Stock unit" name="unit" options={units} value={unit} onChange={e => setUnit(e.target.value)} />}
        {opening && <TextField {...number} name="opening" label={'Opening stock (' + unit + ')'} defaultValue="0" />}
        <TextField name="unitCost" type="number" label={'Cost per ' + unit + ' (₹, optional)'} min="0.000001" max="999999999" step="0.000001"
          hint={item?.unitCost != null ? 'Current price ' + unitPrice(item.unitCost, unit) + '. Leave blank to keep it.' :
            'Used for new bills and waste. Purchases update this price automatically.'} />
        <TextField {...number} name="minimum" label={'Reorder level (' + unit + ')'} defaultValue={item?.minimum ?? 0}
          hint="Low stock warning at or below this level." />
        <TextField {...number} name="critical" label={'Urgent refill level (' + unit + ')'} defaultValue={item?.critical ?? 0}
          hint="Set below the reorder level, or use 0 to skip. Empty stock always shows as out of stock." />
        {editing && <div>
          <Button variant="ghost" disabled={item.balance > 0} onClick={() => { setError(''); setKind('archive') }}>Archive item</Button>
          {item.balance > 0 && <p className="text-xs opacity-70">Only empty items can be archived.</p>}
        </div>}
      </>}
      {movement && <>
        <SelectField label="Stock action" options={['purchase','usage','waste','count'].map(value => ({ value, label: actions[value] }))}
          value={kind} onChange={e => { setKind(e.target.value); setAmount(''); setError('') }} />
        {kind === 'usage' && <p className="text-sm">Sales with recipes already deduct stock. Record only additional usage here.</p>}
        <TextField {...number} name="quantity" min={kind === 'count' ? 0 : step}
          label={(kind === 'count' ? 'Actual stock on hand' : 'Quantity') + ' (' + unit + ')'}
          hint={kind === 'count' ? 'This replaces the recorded balance with your count.' : undefined}
          value={amount} onChange={e => setAmount(e.target.value)} />
        {kind === 'purchase' && <TextField type="number" required name="totalInr" label="Total purchase cost (₹)" min="0.01" step="0.01" max="9999999999.99" />}
        {kind === 'purchase' && <TextField name="supplier" defaultValue={supplier} label="Supplier (optional)" placeholder="e.g. Sunrise Dairy" maxLength={80} />}
        <TextField key={kind} label={reason ? 'Reason' : kind === 'purchase' ? 'Invoice or note (optional)' : 'Note (optional)'}
          name="note" maxLength={160} required={reason} />
        {after != null && <p className="rounded-xl bg-black/5 p-3 text-sm dark:bg-white/5" role="status">
          {after < 0 ? 'Quantity exceeds stock on hand.' : 'New balance · ' + formatNumber(after) + ' ' + unit}
        </p>}
      </>}
      {kind === 'archive' && <p>Move this empty item to Archived? Its history stays available.</p>}
      {kind === 'restore' && <p>Return this item to the active stock list with its previous reorder level?</p>}
      {error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
    </form>
  </Modal>
}
