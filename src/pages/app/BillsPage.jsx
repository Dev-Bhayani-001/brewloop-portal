import { Fragment, useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useSearchParams } from 'react-router-dom'
import { Ban, ChevronDown, Plus, ReceiptText } from 'lucide-react'

import RefundModal from '../../features/billing/RefundModal'
import PaymentDetails from '../../features/billing/PaymentDetails'
import ReceiptButton from '../../features/billing/ReceiptButton'
import Badge from '../../components/Badge'
import Button from '../../components/Button'
import EmptyState from '../../components/EmptyState'
import { TextField } from '../../components/Field'
import Modal from '../../components/Modal'
import PageHeader from '../../components/PageHeader'
import SearchInput from '../../components/SearchInput'
import SegmentedControl from '../../components/SegmentedControl'
import { selectSession, selectMayBill } from '../../app/selectors'
import { billingApi } from '../../services/apiClient'
import { voidBill } from '../../features/billing/billingThunks'
import { toastShown } from '../../features/ui/uiSlice'
import { formatCurrency, formatDateTime } from '../../utils/format'

const RANGES = { today: 'today', week: '7days', month: '30days', all: 'all' }

function VoidBillModal({ bill, customerName, onClose, onSaved }) {
  const dispatch = useDispatch()
  const [prepared, setPrepared] = useState(null)
  const [error, setError] = useState('')
  const [reason, setReason] = useState('')

  const [pending, setPending] = useState(false)

  const confirm = async () => {
    setPending(true)
    const action = await dispatch(voidBill({ billId: bill.id, reason, prepared }))
    setPending(false)
    if (voidBill.rejected.match(action)) {
      const known = ['REWARD_IN_USE', 'LOYALTY_CONFLICT', 'RESTORE_LIMIT', 'BILL_ALREADY_VOID', 'BILL_REFUNDED']
      setError(known.includes(action.error.code) ? action.error.message : 'Void unconfirmed. Check the bill status before trying again.')
      return
    }
    window.dispatchEvent(new Event('brewloop-stock-changed'))
    const cancelled = (action.payload?.rewardChanges || []).filter((change) => change.status === 'cancelled').length
    dispatch(
      toastShown({
        title: 'Bill voided',
        description: !bill.customerId ? 'Walk-in sale reversed.' : cancelled
          ? `Offer progress reversed and ${cancelled} unused reward cancelled.`
          : 'Offer progress has been reversed.',
      }),
    )
    onSaved()
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      title="Void this bill?"
      description={`${formatCurrency(bill.total)} for ${customerName} · ${formatDateTime(bill.createdAt)}`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Keep bill
          </Button>
          <Button variant="danger" icon={Ban} onClick={confirm} disabled={pending || prepared === null || !reason.trim()}>
            Void bill
          </Button>
        </>
      }
    >
      <p className="mb-4 text-sm text-espresso-600">
        Voiding reverses the recorded payment. Return funds separately. The original receipt stays in history. {bill.customerId && 'Stamps and rewards will be recalculated.'}
      </p>
      <fieldset className="mb-5 space-y-2 text-sm" disabled={pending}>
        <legend className="mb-1 font-semibold">Was the order prepared?</legend>
        {[false, true].map(made => (
          <label key={String(made)} className="flex cursor-pointer gap-2 rounded-xl border border-current/20 p-3">
            <input type="radio" name="prepared" checked={prepared === made} onChange={() => setPrepared(made)} />
            {made ? 'Yes, record ingredients as waste' : 'No, return ingredients to stock'}
          </label>
        ))}
      </fieldset>
      {error && <p role="alert" className="mb-3 text-sm text-red-700">{error}</p>}
      <TextField
        label="Reason"
        placeholder="e.g. Wrong customer, entered twice"
        value={reason}
        onChange={(event) => setReason(event.target.value)}
        autoFocus
      />
    </Modal>
  )
}

export default function BillsPage() {
  const [params] = useSearchParams()
  const initialBill = params.get('bill') || ''
  const [range, setRange] = useState(initialBill ? 'all' : 'week')
  const [query, setQuery] = useState(initialBill)
  const [expandedId, setExpandedId] = useState(initialBill || null)
  const mayBill = useSelector(selectMayBill)
  const canVoid = useSelector(selectSession)?.role === 'manager'
  const [refunding, setRefunding] = useState(null)
  const [voiding, setVoiding] = useState(null)
  const [page, setPage] = useState(1)
  const [revision, setRevision] = useState(0)
  const [response, setResponse] = useState(null)
  const key = JSON.stringify([range, query, page, revision])
  const result = response?.key === key ? response.data : null
  const failed = response?.key === key && response.failed
  const refresh = () => setRevision((value) => value + 1)

  useEffect(() => {
    let current = true
    const timer = setTimeout(async () => {
      try {
        const data = await billingApi.getBills({ filter: RANGES[range], search: query.trim(), page })
        if (current) setResponse({ key, data })
      } catch {
        if (current) setResponse({ key, failed: true })
      }
    }, query ? 250 : 0)
    return () => {
      current = false
      clearTimeout(timer)
    }
  }, [key, range, query, page])

  return (
    <>
      <PageHeader
        eyebrow="Counter"
        title="Bills"
        description="Review sales, discounts and voids across the selected period."
        actions={<>
          {canVoid && <Button variant="secondary" to="/closing">Daily closing</Button>}
          {mayBill && <Button icon={Plus} to="/bills/new">New bill</Button>}
        </>}
      />

      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <SegmentedControl
          value={range}
          onChange={(value) => {
            setRange(value)
            setPage(1)
          }}
          options={[
            { value: 'today', label: 'Today' },
            { value: 'week', label: '7 days' },
            { value: 'month', label: '30 days' },
            { value: 'all', label: 'All' },
          ]}
        />
        <SearchInput
          className="md:w-72"
          placeholder="Name, phone or bill ID"
          value={query}
          onChange={(event) => { setQuery(event.target.value); setPage(1) }}
        />
      </div>

      {result && (
        <dl className="card mb-4 grid grid-cols-2 gap-5 p-5 sm:grid-cols-4">
          {[
            ['Net sales', formatCurrency(result.activeTotal)],
            ['Active bills', result.activeCount],
            ['Discounts', formatCurrency(result.discounts)],
            ['Voided bills', result.total - result.activeCount],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="text-sm text-espresso-500">{label}</dt>
              <dd className="tabular mt-1 text-2xl font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
      )}
      <div className="card overflow-hidden">
        {failed ? (
          <div role="alert" className="p-6">Bills could not load. <Button onClick={refresh}>Retry</Button></div>
        ) : !result ? (
          <p role="status" className="p-6">Loading bills…</p>
        ) : result.items.length ? (
          <div className="overflow-x-auto">
            <table className="w-full md:min-w-[720px] text-left text-sm">
              <thead className="border-b border-cream-200 text-[11px] font-medium tracking-[0.12em] text-espresso-500 uppercase">
                <tr>
                  <th className="w-8 px-3 py-3" />
                  <th className="hidden px-3 py-3 font-medium md:table-cell">When</th>
                  <th className="px-3 py-3 font-medium">Customer</th>
                  <th className="hidden px-3 py-3 font-medium md:table-cell">Items</th>
                  <th className="hidden px-3 py-3 font-medium md:table-cell">Recorded by</th>
                  <th className="px-3 py-3 text-right font-medium">Total</th>
                  <th className="hidden px-5 py-3 text-right font-medium md:table-cell" />
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-200">
                {result.items.map((bill) => {
                  const customer = bill.customer
                  const units = (bill.lines || bill.items || []).reduce((sum, line) => sum + line.quantity, 0)
                  const expanded = expandedId === bill.id
                  const isVoid = bill.status === 'void'
                  return (
                    <Fragment key={bill.id}>
                      <tr className={isVoid ? 'bg-cream-50/60 text-espresso-400' : ''}>
                        <td className="px-3 py-3">
                          <button
                            type="button"
                            onClick={() => setExpandedId(expanded ? null : bill.id)}
                            className="-mx-2 cursor-pointer rounded p-3 text-espresso-400 hover:bg-cream-100 hover:text-espresso-700"
                            aria-label={expanded ? 'Hide items' : 'Show items'}
                            aria-expanded={expanded}
                          >
                            <ChevronDown className={`size-4 transition ${expanded ? 'rotate-180' : ''}`} />
                          </button>
                        </td>
                        <td className="hidden px-3 py-3 whitespace-nowrap md:table-cell">{formatDateTime(bill.createdAt)}</td>
                        <td className="px-3 py-3">
                          {bill.customerId ? <Link to={`/customers/${bill.customerId}`} className="font-medium wrap-anywhere hover:underline">
                            {customer?.name || 'Customer'}
                          </Link> : <span className="font-medium">Walk-in</span>}
                          <div className="text-xs text-espresso-500 md:hidden">
                            {formatDateTime(bill.createdAt)} {isVoid && '· Voided'} {!!bill.refunds?.length && (bill.total ? '· Partial refund' : '· Refunded')}
                          </div>
                        </td>
                        <td className="hidden max-w-[240px] truncate md:table-cell px-3 py-3 text-espresso-600">
                          {units} {units === 1 ? 'item' : 'items'}
                          {bill.discount > 0 && (
                            <Badge tone="success" className="ml-2">
                              Reward
                            </Badge>
                          )}
                        </td>
                        <td className="hidden px-3 py-3 text-espresso-600 md:table-cell">{bill.creator?.firstName || '—'}</td>
                        <td className={`tabular px-3 py-3 text-right font-semibold ${isVoid ? 'line-through' : ''}`}>
                          {formatCurrency(bill.total)}
                        </td>
                        <td className="hidden px-5 py-3 text-right md:table-cell">
                          {isVoid ? (
                            <Badge tone="danger">Void</Badge>
                          ) : bill.refunds?.length ? (
                            <Badge tone="neutral">{bill.total ? 'Partial refund' : 'Refunded'}</Badge>
                          ) : canVoid && (
                            <Button variant="ghost" size="sm" onClick={() => setVoiding(bill)}>
                              Void
                            </Button>
                          )}
                        </td>
                      </tr>
                      {expanded && (
                        <tr className="bg-cream-50">
                          <td />
                          <td colSpan={6} className="px-3 pt-1 pb-4">
                            <div className="mb-2 flex items-center justify-between md:hidden">
                              <span>By {bill.creator?.firstName || '—'}</span>
                              {!isVoid && canVoid && !bill.refunds?.length && <Button variant="ghost" size="sm" onClick={() => setVoiding(bill)}>Void bill</Button>}
                            </div>
                            <ul className="max-w-md space-y-1 text-[13px]">
                              {(bill.lines || bill.items || []).map((line) => (
                                <li key={line.itemId || line.id || line.name} className="flex justify-between">
                                  <span>
                                    {line.quantity}× {line.name}{line.returned > 0 && ` · ${line.returned} returned`}
                                  </span>
                                  <span className="tabular">{formatCurrency(line.quantity * line.unitPrice)}</span>
                                </li>
                              ))}
                              {bill.discount > 0 && (
                                <li className="flex justify-between text-roast-600">
                                  <span>Reward</span>
                                  <span className="tabular">−{formatCurrency(bill.discount)}</span>
                                </li>
                              )}
                            </ul>
                            <PaymentDetails bill={bill} />
                            {canVoid && bill.refunds?.map(r => <p className="text-xs wrap-anywhere" key={r.id}>{r.prepared ? 'Prepared' : 'Stock returned'} · {r.reason}</p>)}
                            {!isVoid && <div className="mt-3 flex flex-wrap gap-2">
                              <ReceiptButton bill={bill} />
                              {canVoid && bill.total > 0 && bill.payments && <Button variant="secondary" onClick={() => setRefunding(bill)}>Refund items</Button>}
                              {canVoid && bill.total > 0 && !bill.payments && <p className="text-xs">Older sale. Payment method unavailable for item refunds.</p>}
                            </div>}
                            {canVoid && <Link className="mt-3 inline-block text-sm underline" to={'/activity?bill=' + bill.id}>View bill history →</Link>}
                            {isVoid && bill.voidReason && (
                              <p className="mt-2 text-[13px] text-red-700">Voided: {bill.voidReason} · {bill.prepared ? 'Prepared · ingredients wasted' : 'Stock reversed'}</p>
                            )}
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState icon={ReceiptText} title="No bills in this period" />
        )}
        {result?.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-cream-200 p-3 text-sm">
            <Button variant="secondary" size="sm" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</Button>
            <span>Page {page} of {result.totalPages} · {result.total} bills</span>
            <Button variant="secondary" size="sm" disabled={page >= result.totalPages} onClick={() => setPage(page + 1)}>Next</Button>
          </div>
        )}
      </div>

      {refunding && <RefundModal bill={refunding} onClose={() => setRefunding(null)}
        onSaved={() => { setRefunding(null); refresh() }} />}
      {voiding && (
        <VoidBillModal
          bill={voiding}
          customerName={voiding.customer?.name ?? 'Walk-in'}
          onSaved={() => { setVoiding(null); refresh() }}
          onClose={() => setVoiding(null)}
        />
      )}
    </>
  )
}
