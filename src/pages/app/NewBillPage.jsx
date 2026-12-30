import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Check, Gift, MessageSquare, Minus, Plus, ShoppingBag, Sparkles, Trash2, X } from 'lucide-react'

import { otpEnabled } from '../../features/auth/localOtp'
import { useOnline } from '../../features/pwa/useOnline'
import ReceiptButton from '../../features/billing/ReceiptButton'
import RepeatOrder from '../../features/billing/RepeatOrder'
import { MAX_QUANTITY, quickPicks, currentLines, searchChoice } from '../../features/billing/quickOrder'
import { fetchMenu } from '../../features/menu/menuSlice'
import { billingApi } from '../../services/apiClient'
import { pendingCheckout } from '../../features/billing/pending'
import Avatar from '../../components/Avatar'
import Button from '../../components/Button'
import EmptyState from '../../components/EmptyState'
import PageHeader from '../../components/PageHeader'
import SearchInput from '../../components/SearchInput'
import StampProgress from '../../components/StampProgress'
import CustomerLookup from '../../features/counter/CustomerLookup'
import { fetchCustomerLoyalty } from '../../features/loyalty/loyaltySlice'
import PaymentDetails, { AmountFields } from '../../features/billing/PaymentDetails'
import { methods, paymentParts, parseAmount } from '../../features/billing/payments'
import { recordBill } from '../../features/billing/billingThunks'
import {
  computeRewardDiscount,
  describeReward,
  isOfferLive,
  unitsEarned,
} from '../../features/offers/offersEngine'
import { toastShown } from '../../features/ui/uiSlice'
import {
  selectSession,
  selectBills,
  selectCustomers,
  selectCategories,
  selectItems,
  selectLookups,
  selectOffers,
} from '../../app/selectors'
import { useCustomerLoyalty } from '../../hooks/useCustomerLoyalty'
import { categoryIcon } from '../../utils/categoryIcon'
import { formatCurrency } from '../../utils/format'


/** Cart state & derived totals for the bill being built. */
function useCart() {
  const [lines, setLines] = useState([])

  const add = (item) =>
    setLines((current) => {
      const existing = current.find((line) => line.itemId === item.id)
      if (existing) {
        return current.map((line) =>
          line === existing ? { ...line, quantity: Math.min(MAX_QUANTITY, line.quantity + 1) } : line,
        )
      }
      return [...current, { itemId: item.id, name: item.name, quantity: 1, unitPrice: item.price }]
    })

  const changeQuantity = (itemId, delta) =>
    setLines((current) =>
      current
        .map((line) =>
          line.itemId === itemId ? { ...line, quantity: Math.min(MAX_QUANTITY, line.quantity + delta) } : line,
        )
        .filter((line) => line.quantity > 0),
    )

  const subtotal = lines.reduce((sum, line) => sum + line.quantity * Math.round(line.unitPrice * 100), 0) / 100
  const itemCount = lines.reduce((sum, line) => sum + line.quantity, 0)
  return { lines, add, repeat: setLines, changeQuantity, clear: () => setLines([]), subtotal, itemCount }
}

function MenuGrid({ onAdd, lines }) {
  const manager = useSelector(selectSession)?.role === 'manager'
  const allCategories = useSelector(selectCategories)
  const allItems = useSelector(selectItems)
  const bills = useSelector(selectBills)
  const activeCategories = new Set(allCategories.filter(category => category.active).map(category => category.id))
  const items = allItems.filter(item => item.active && activeCategories.has(item.categoryId))
  const picks = quickPicks(items, bills)
  // Hide categories with nothing on sale so staff never tap into an empty tab.
  const categories = allCategories.filter(
    (category) => category.active && items.some((item) => item.categoryId === category.id),
  )
  const categoriesById = Object.fromEntries(allCategories.map((category) => [category.id, category]))
  const [categoryId, setCategoryId] = useState('all')
  const [query, setQuery] = useState('')

  const quantities = Object.fromEntries(lines.map((line) => [line.itemId, line.quantity]))
  const visible = items.filter(
    (item) =>
      (categoryId === 'all' || item.categoryId === categoryId) &&
      item.name.toLowerCase().includes(query.trim().toLowerCase()),
  )

  return (
    <section className="card p-4 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="display-title text-[22px] leading-tight">Tap to add</h2>
        <SearchInput
          className="sm:w-56"
          placeholder="Find item"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          aria-label="Find menu item"
          onKeyDown={event => {
            if (event.key === 'Escape') setQuery('')
            if (event.key !== 'Enter' || event.nativeEvent.isComposing || event.repeat) return
            event.preventDefault()
            const match = searchChoice(query, visible)
            if (match) {
              onAdd(match)
              setQuery('')
            }
          }}
        />
      </div>
      {query && searchChoice(query, visible) &&
        <p className="mt-2 text-xs text-espresso-600">Press Enter to add {searchChoice(query, visible).name}</p>}
      {!query && categoryId === 'all' && picks.length > 0 && (
        <div className="mt-4">
          <p className="eyebrow">Quick picks · recent sales</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {picks.map(item => <button key={item.id} type="button" onClick={() => onAdd(item)}
              className="rounded-xl bg-tint-sand px-3 py-2.5 text-left text-sm font-medium wrap-anywhere hover:ring-1">
              + {item.name} · {formatCurrency(item.price)}
            </button>)}
          </div>
        </div>
      )}
      <div className="-mx-1 mt-4 flex gap-1.5 overflow-x-auto px-1 pb-1">
        {[{ id: 'all', name: 'All' }, ...categories].map((category) => (
          <button
            key={category.id}
            type="button"
            onClick={() => setCategoryId(category.id)}
            aria-pressed={categoryId === category.id}
            className={`rounded-full px-3.5 py-1.5 text-sm font-medium whitespace-nowrap transition ${
              categoryId === category.id
                ? 'bg-espresso-900 text-cream-50'
                : 'bg-cream-100 text-espresso-600 hover:bg-cream-200 hover:text-espresso-900'
            }`}
          >
            {category.name}
          </button>
        ))}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-4">
        {visible.map((item) => {
          const Icon = categoryIcon(categoriesById[item.categoryId]?.name)
          const quantity = quantities[item.id]
          return (
          <button
            key={item.id}
            type="button"
            onClick={() => onAdd(item)}
            aria-label={`Add ${item.name}, ${formatCurrency(item.price)}${quantity ? `, ${quantity} in bill` : ''}`}
            className={`relative flex min-h-[104px] flex-col justify-between rounded-2xl p-4 text-left transition active:scale-[0.98] ${
              quantity
                ? 'bg-white ring-2 ring-espresso-900 dark:bg-[#25211c] dark:ring-roast-400'
                : 'bg-cream-50 ring-1 ring-espresso-900/6 hover:bg-white hover:shadow-soft dark:bg-[#161412] dark:ring-white/10 dark:hover:bg-white/10'
            }`}
          >
            {item.image ? (
              <img src={item.image} alt="" className="size-10 rounded-lg object-cover" />
            ) : (
              <Icon className="size-4 text-espresso-400 dark:text-cream-300/70" strokeWidth={1.75} aria-hidden="true" />
            )}
            <span className="mt-3 pr-6 text-sm leading-snug font-medium text-espresso-900 dark:text-cream-50">{item.name}</span>
            <div className="mt-0.5 flex items-center justify-between gap-1 text-[13px] text-espresso-500 dark:text-cream-300/70">
              <span className="tabular">{formatCurrency(item.price)}</span>
              {item.calories != null && (
                <span className="text-[11px] opacity-80">{item.calories} kcal</span>
              )}
            </div>
            {quantity && (
              <span className="absolute top-3 right-3 flex size-6 animate-pop-in items-center justify-center rounded-full bg-espresso-900 text-[11px] font-medium text-cream-50 dark:bg-roast-500">
                {quantity}
              </span>
            )}
          </button>
          )
        })}
      </div>
      {!visible.length && (
        <p className="py-10 text-center text-sm text-espresso-500">
          {items.length ? 'No items match your search.' : manager
            ? <Button to="/menu" variant="secondary">Add a menu item to start billing</Button>
            : 'Ask your manager to add a menu item before starting a bill.'}
        </p>
      )}
    </section>
  )
}

function BillSaved({ result, customerId, onNext }) {
  const navigate = useNavigate()
  const loyalty = useCustomerLoyalty(customerId)
  const offers = useSelector(selectOffers)
  const lookups = useSelector(selectLookups)
  const offersById = Object.fromEntries(offers.map((offer) => [offer.id, offer]))

  return (
    <div className="relative mx-auto max-w-xl">
      <div className="animate-pop-in overflow-hidden rounded-3xl bg-white shadow-lifted dark:bg-[#1a1714]">
        <div className="bg-espresso-900 px-6 py-8 text-center text-cream-50">
          <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-cream-50/10 ring-1 ring-white/15">
            <Check className="size-5 text-cream-50" strokeWidth={2} />
          </span>
          <p className="mt-3 text-sm text-cream-300">{customerId ? `Bill saved for ${loyalty?.customer.name ?? 'customer'}` : 'Walk-in bill saved'}</p>
          <p className="tabular display-title mt-1 text-[56px] leading-none text-cream-50">{formatCurrency(result.bill.total)}</p>
          <PaymentDetails bill={result.bill} />
          {result.bill.discount > 0 && (
            <p className="mt-1 text-sm text-roast-200">Reward applied · saved {formatCurrency(result.bill.discount)}</p>
          )}
        </div>

        {result.newRewards.length > 0 && (
          <div className="flex items-start gap-3 border-b border-roast-100 bg-roast-50 px-6 py-4">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-roast-500 text-white">
              <Gift className="size-4" strokeWidth={1.75} />
            </span>
            <div>
              <p className="display-title text-xl">Reward earned</p>
              <p className="text-sm text-espresso-700">
                {result.newRewards.map(reward => (
                  <span className="block" key={reward.id}>
                    {describeReward(offersById[reward.offerId], lookups)} · {reward.availableOn ? 'Ready tomorrow (IST)' : 'Ready on the next bill'}
                  </span>
                ))}
              </p>
              {result.smsDelivered && (
                <p className="mt-1 flex items-center gap-1 text-xs text-espresso-500">
                  <MessageSquare className="size-3" /> SMS sent to {loyalty?.customer.phone}
                </p>
              )}
            </div>
          </div>
        )}

        {otpEnabled && result.receiptClaim && <p className="px-6 py-4 text-center text-sm">
          Open the receipt now for a one-time loyalty QR. Bill history won’t show it again.
        </p>}
        {!!loyalty?.offerProgress.length && <div className="space-y-4 px-6 py-5">
          <p className="eyebrow">Offer progress</p>
          {loyalty?.offerProgress.map(({ offer, count, threshold }) => (
            <div key={offer.id} className="flex items-center justify-between gap-4">
              <p className="text-sm font-medium">{offer.name}</p>
              <StampProgress count={count} threshold={threshold} size="sm" />
            </div>
          ))}
        </div>}

        <div className="grid grid-cols-2 items-center gap-2 border-t border-cream-200 p-4 sm:flex sm:justify-between">
          <ReceiptButton bill={result.bill} receiptClaim={result.receiptClaim} />
          {customerId && <Button variant="ghost" size="sm" onClick={() => navigate(`/customers/${customerId}`)}>Customer</Button>}
          <Button variant="accent" className="col-span-2" icon={Plus} onClick={onNext}>Next bill</Button>
        </div>
      </div>
    </div>
  )
}

export default function NewBillPage() {
  const online = useOnline()
  const dispatch = useDispatch()
  const [params, setParams] = useSearchParams()
  const customerId = params.get('customer')
  const walkIn = !customerId && params.get('walkIn') === '1'
  const loyalty = useCustomerLoyalty(customerId)
  const offers = useSelector(selectOffers)
  const { itemsById, categoriesById } = useSelector(selectLookups)
  const ready = walkIn || !!loyalty
  const cart = useCart()
  const [mode, setMode] = useState(null)
  const [split, setSplit] = useState({})
  const [rewardId, setRewardId] = useState(params.get('reward'))
  const session = useSelector(selectSession)
  const customers = useSelector(selectCustomers)
  const journal = () => pendingCheckout(session, window.localStorage)
  const [pending, setPending] = useState(() => {
    try { return journal().read() } catch { return null }
  })
  const [checked, setChecked] = useState(null)
  const [saving, setSaving] = useState(false)
  const [result, setResult] = useState(null)

  const offersById = Object.fromEntries(offers.map((offer) => [offer.id, offer]))
  const lookups = { itemsById, categoriesById }
  const selectedReward = loyalty?.availableRewards.find((reward) => reward.id === rewardId)
  const discount = selectedReward
    ? computeRewardDiscount({
        offer: offersById[selectedReward.offerId],
        lines: cart.lines,
        subtotal: cart.subtotal,
        itemsById,
      })
    : 0

  // Live preview of the stamps this bill will earn before it's saved.
  const total = Number(Math.max(0, cart.subtotal - discount).toFixed(2))
  const due = Math.round(total * 100)
  const payments = paymentParts(mode, split, due)
  const outstanding = due - Object.values(split).reduce((n, s) => n + (parseAmount(s) ?? 0), 0)
  const draftBill = { total, lines: cart.lines, subtotal: cart.subtotal, createdAt: new Date().toISOString() }
  const eligible = (loyalty ? offers : [])
    .filter((offer) => isOfferLive(offer) && offer.id !== selectedReward?.offerId)
    .map((offer) => ({ offer, units: unitsEarned(offer, draftBill, itemsById) }))
    .filter((entry) => entry.units > 0)
  const earnings = eligible.filter(({ offer }) =>
    !loyalty.offerProgress.some(p => p.offer.id === offer.id && p.creditedToday))

  const setCustomer = (id, asWalkIn = false) => {
    const next = new URLSearchParams(params)
    if (id) next.set('customer', id)
    else next.delete('customer')
    if (asWalkIn) next.set('walkIn', '1')
    else next.delete('walkIn')
    next.delete('reward')
    setRewardId(null)
    setParams(next, { replace: true })
  }


  const save = async () => {
    if (saving || !navigator.onLine) return
    setSaving(true)
    try {
      const order = pending || journal().begin(customerId, cart.lines, selectedReward?.id, total, payments)
      const action = await dispatch(recordBill(order))
      if (recordBill.fulfilled.match(action)) {
        journal().clear(order.checkoutId)
        setPending(null)
        window.dispatchEvent(new Event('brewloop-stock-changed'))
        setResult(action.payload)
        window.scrollTo({ top: 0, behavior: 'instant' })
      } else if (['PAYMENT_MISMATCH', 'BILL_LIMIT'].includes(action.error.code)) {
        journal().clear(order.checkoutId)
        setPending(null)
        setChecked(null)
        setMode(null)
        dispatch(toastShown({ tone: 'error', title: 'Bill not saved', description: action.error.message }))
      } else if (['REWARD_LOCKED', 'REWARD_NOT_AVAILABLE', 'REWARD_NOT_APPLICABLE', 'REWARD_NOT_FOUND'].includes(action.error.code)) {
        journal().clear(order.checkoutId)
        setPending(null)
        setChecked(null)
        setRewardId(null)
        dispatch(fetchCustomerLoyalty(order.customerId))
        dispatch(toastShown({ tone: 'error', title: 'Review reward and total', description: action.error.message }))
      } else if (['INSUFFICIENT_STOCK', 'MENU_CHANGED', 'INVALID_ITEMS'].includes(action.error.code)) {
        journal().clear(order.checkoutId)
        setPending(null)
        setChecked(null)
        let description = action.error.message
        if (action.error.code !== 'INSUFFICIENT_STOCK') {
          const menu = await dispatch(fetchMenu())
          if (fetchMenu.fulfilled.match(menu)) {
            const byId = entries => Object.fromEntries(entries.map(entry => [entry.id, entry]))
            const updated = currentLines(order.lines, byId(menu.payload.items), byId(menu.payload.categories))
            setCustomer(order.customerId, order.customerId === null)
            cart.repeat(updated || [])
            description = updated
              ? 'Review the updated prices before saving.'
              : 'Some items are no longer available. Rebuild this bill from the current menu.'
          } else {
            description = 'The menu changed and could not be refreshed. Reconnect and reload before saving.'
          }
        }
        dispatch(toastShown({ tone: 'error', title: 'Bill not saved', description }))
      } else {
        setPending(order)
        setChecked(null)
        dispatch(toastShown({ tone: 'error', title: 'Checkout unconfirmed', description: 'Check the receipt before continuing.' }))
      }
    } catch {
      try { setPending(journal().read()) } catch { /* Storage is unavailable. */ }
      dispatch(toastShown({ tone: 'error', title: 'Check browser storage and any unresolved sale before continuing.' }))
    } finally {
      setSaving(false)
    }
  }

  async function checkReceipt() {
    setSaving(true)
    try {
      const data = await billingApi.getBills({ filter: 'all', checkoutId: pending.checkoutId })
      setChecked(data.items[0] || false)
    } catch {
      dispatch(toastShown({ tone: 'error', title: 'Could not check receipt. Reconnect and try again.' }))
    } finally {
      setSaving(false)
    }
  }

  const startNext = () => {
    if (pending) journal().clear(pending.checkoutId)
    setPending(null)
    setChecked(null)
    setMode(null)
    setSplit({})
    setResult(null)
    window.scrollTo({ top: 0, behavior: 'instant' })
    cart.clear()
    setCustomer(null)
  }

  if (pending) return (
    <section className="card mx-auto flex max-w-lg flex-col gap-4 p-6">
      <h1 className="display-title text-3xl">Resolve previous checkout</h1>
      <p>{pending.customerId === null ? 'Walk-in' : customers.find(c => c.id === pending.customerId)?.name ?? 'Loading customer…'}</p>
      <p>Check the receipt before starting another sale. No automatic charge or retry has been made.</p>
      <p className="text-sm">Reference {pending.checkoutId.slice(0, 8)} · Quantity {pending.lines.reduce((n, line) => n + line.quantity, 0)}</p>
      <PaymentDetails bill={pending} />
      <Button onClick={checkReceipt} loading={saving}>Check receipt</Button>
      {checked?.status === 'active' && <ReceiptButton bill={checked} />}
      {checked && <p role="status">Receipt {checked.id.slice(0, 8)} · {checked.customer?.name ?? 'Walk-in'} · {formatCurrency(checked.total)} · {checked.status}</p>}
      {checked === false && <>
        <p>No matching receipt yet. Retry the original order only if this sale should go through.</p>
        <ul>{pending.lines.map(line => <li key={line.itemId}>{line.quantity} × {itemsById[line.itemId]?.name ?? line.itemId}</li>)}</ul>
        <Button variant="accent" loading={saving} disabled={!online || (pending.customerId !== null && !customers.some(c => c.id === pending.customerId))} onClick={save}>Retry same checkout</Button>
      </>}
      {checked !== null && <Button variant="secondary" disabled={saving} onClick={startNext}>
        {checked ? 'Acknowledge and start next bill' : 'I checked the ledger · discard pending sale'}
      </Button>}
      <Button variant="ghost" to="/bills">Review bills</Button>
    </section>
  )

  if (result) return <BillSaved result={result} customerId={result.bill.customerId} onNext={startNext} />

  return (
    <>
      <PageHeader eyebrow="Counter" title="New bill" />

      <div inert={saving} className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 space-y-6">
          {!ready && (
            <section id="payer" className="relative z-10 rounded-3xl bg-tint-sand p-5 shadow-soft">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="display-title text-[22px] leading-tight">Walk-in or loyalty?</h2>
                  <p className="mt-1 text-sm opacity-80">Walk-ins can pay without sharing a phone number.</p>
                </div>
                <Button variant="primary" onClick={() => setCustomer(null, true)}>Walk-in sale</Button>
              </div>
              <CustomerLookup size="md" onSelect={(customer) => setCustomer(customer.id)} />
            </section>
          )}
          {walkIn && <div className="flex items-center justify-between gap-3 rounded-2xl bg-tint-sand p-4">
            <div>
              <h2 className="font-semibold">Walk-in sale</h2>
              <p className="text-sm opacity-80">No details needed.{otpEnabled && offers.some(offer => isOfferLive(offer)) && ' Guests can claim eligible stamps later.'}</p>
            </div>
            <Button variant="secondary" size="sm" onClick={() => setCustomer(null)}>Add loyalty</Button>
          </div>}
          {loyalty && <div className="flex items-center justify-between gap-2 lg:hidden">
            <p className="truncate font-semibold">{loyalty.customer.name}</p>
            <Button variant="secondary" size="sm" onClick={() => setCustomer(null)}>Change customer</Button>
          </div>}
          {loyalty && !cart.lines.length && <RepeatOrder key={customerId} customerId={customerId}
            items={itemsById} categories={categoriesById} onRepeat={cart.repeat} />}
          <MenuGrid onAdd={cart.add} lines={cart.lines} />
        </div>

        <aside id="cart" className="scroll-mt-20 lg:sticky lg:top-8 lg:self-start">
          <section className="flex flex-col overflow-hidden rounded-3xl bg-white shadow-soft dark:bg-[#1a1714] dark:ring-1 dark:ring-white/10">
            <header className="border-b border-cream-200 p-5 dark:border-white/10">
              {loyalty ? (
                <div className="flex items-center gap-3">
                  <Avatar name={loyalty.customer.name} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-espresso-950 dark:text-cream-50">{loyalty.customer.name}</p>
                    <p className="font-mono text-xs text-espresso-500 dark:text-cream-300/70">{loyalty.card?.cardNumber}</p>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => setCustomer(null)} aria-label="Change customer">
                    <X className="size-4" />
                  </Button>
                </div>
              ) : (
                <p className="text-sm text-espresso-500 dark:text-cream-300/70">{walkIn ? 'Walk-in · No customer details' : 'Choose walk-in or select a customer.'}</p>
              )}
            </header>

            {cart.lines.length ? (
              <ul className="max-h-[320px] divide-y divide-cream-200 overflow-y-auto dark:divide-white/10">
                {cart.lines.map((line) => (
                  <li key={line.itemId} className="flex items-center gap-3 px-5 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-espresso-900 dark:text-cream-50">{line.name}</p>
                      <p className="tabular text-xs text-espresso-500 dark:text-cream-300/70">{formatCurrency(line.unitPrice)} each</p>
                    </div>
                    <div className="flex items-center rounded-lg border border-cream-300 dark:border-white/15 dark:bg-white/5">
                      <button
                        type="button"
                        onClick={() => cart.changeQuantity(line.itemId, -1)}
                        className="p-1.5 text-espresso-600 hover:text-espresso-900 dark:text-cream-300 dark:hover:text-cream-50"
                        aria-label={`Remove one ${line.name}`}
                      >
                        {line.quantity === 1 ? <Trash2 className="size-3.5" /> : <Minus className="size-3.5" />}
                      </button>
                      <span className="tabular w-6 text-center text-sm font-medium">{line.quantity}</span>
                      <button
                        type="button"
                        onClick={() => cart.changeQuantity(line.itemId, 1)}
                        className="p-1.5 text-espresso-600 hover:text-espresso-900 dark:text-cream-300 dark:hover:text-cream-50"
                        aria-label={`Add one ${line.name}`}
                      >
                        <Plus className="size-3.5" />
                      </button>
                    </div>
                    <p className="tabular min-w-16 text-right text-sm font-medium text-espresso-900 dark:text-cream-50">
                      {formatCurrency(line.quantity * line.unitPrice)}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState icon={ShoppingBag} title="Bill is empty" description="Tap menu items to add them." />
            )}

            {loyalty?.availableRewards.length > 0 && (
              <div className="border-t border-cream-200 px-5 py-4 dark:border-white/10">
                <p className="eyebrow mb-2 flex items-center gap-1.5 text-roast-600 dark:text-roast-400">
                  <Gift className="size-3" /> Apply a reward
                </p>
                <div className="space-y-1.5">
                  {loyalty.availableRewards.map((reward) => {
                    const offer = offersById[reward.offerId]
                    const checked = reward.id === rewardId
                    return (
                      <label
                        key={reward.id}
                        className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 text-sm transition ${
                          checked ? 'border-roast-400 bg-roast-50 dark:bg-roast-950/40' : 'border-cream-200 hover:bg-cream-50 dark:border-white/10 dark:hover:bg-white/5'
                        }`}
                      >
                        <input
                          type="checkbox"
                          className="accent-roast-500"
                          checked={checked}
                          onChange={() => setRewardId(checked ? null : reward.id)}
                        />
                        <span className="flex-1 text-espresso-800 dark:text-cream-200">{describeReward(offer, lookups)}</span>
                      </label>
                    )
                  })}
                </div>
              </div>
            )}

            {eligible.length > earnings.length && <p className="px-5 py-2 text-sm">Today’s visit already counted (IST).</p>}
            {loyalty?.upcomingRewards.map(r => (
              <p key={r.id} className="px-5 py-2 text-sm">{r.offerName} · Ready tomorrow (IST)</p>
            ))}
            {earnings.length > 0 && loyalty && (
              <div className="border-t border-cream-200 px-5 py-3 dark:border-white/10">
                <p className="flex flex-wrap items-center gap-1.5 text-[13px] text-espresso-600 dark:text-cream-300/80">
                  <Sparkles className="size-3.5 text-roast-500" />
                  Earns{' '}
                  {earnings.map(({ offer, units }, index) => (
                    <span key={offer.id}>
                      <span className="font-medium text-espresso-800 dark:text-cream-100">+{units}</span> {offer.name}
                      {index < earnings.length - 1 ? ',' : ''}
                    </span>
                  ))}
                </p>
              </div>
            )}

            <div className="space-y-1.5 border-t border-cream-200 bg-cream-50 px-5 py-4 text-sm dark:border-white/10 dark:bg-[#151311]">
              <div className="flex justify-between text-espresso-600 dark:text-cream-300/80">
                <span>Subtotal</span>
                <span className="tabular">{formatCurrency(cart.subtotal)}</span>
              </div>
              {selectedReward && (
                <div className="flex justify-between text-roast-600 dark:text-roast-400">
                  <span>Reward</span>
                  <span className="tabular">−{formatCurrency(discount)}</span>
                </div>
              )}
              <div className="flex items-baseline justify-between pt-1">
                <span className="font-semibold text-espresso-950 dark:text-cream-50">Total</span>
                <span className="tabular display-title text-2xl text-espresso-950 dark:text-cream-50">
                  {formatCurrency(total)}
                </span>
              </div>
              {!!cart.lines.length && due > 0 && <fieldset disabled={saving} className="space-y-2 pt-3">
                <legend className="pt-3 font-semibold">Payment received</legend>
                <div className="grid grid-cols-4 gap-1.5">
                  {Object.entries({ ...methods, split: 'Split' }).map(([key, label]) => (
                    <button key={key} type="button" aria-pressed={mode === key} onClick={() => setMode(key)}
                      className={`min-h-11 rounded-xl border px-1 font-semibold transition ${mode === key ? 'border-espresso-900 bg-espresso-900 text-white dark:border-cream-100 dark:bg-cream-100 dark:text-espresso-900' : 'border-current/20 hover:border-current'}`}>
                      {label}
                    </button>
                  ))}
                </div>
                {mode === 'split' && <>
                  <AmountFields values={split} onChange={setSplit} />
                  <p role="status" className="text-xs font-medium">{payments ? 'Total matched' : outstanding === 0 ? 'Check amounts and decimal places.' :
                    formatCurrency(Math.abs(outstanding) / 100) + (outstanding > 0 ? ' remaining' : ' over total')}</p>
                </>}
                <p className="text-xs opacity-80">Confirm payment first. Saving records it without charging the customer.</p>
              </fieldset>}
              {selectedReward && discount === 0 && cart.lines.length > 0 && (
                <p className="text-xs text-amber-700 dark:text-amber-400">This reward doesn't apply to anything on this bill yet.</p>
              )}
              <Button
                size="lg"
                variant="accent"
                className="mt-3 w-full"
                disabled={!online || !ready || !payments || !cart.lines.length || (selectedReward && discount === 0)}
                loading={saving}
                onClick={save}
              >
                {!online ? 'Reconnect to save bill' : !ready ? 'Choose walk-in or loyalty' : cart.lines.length ? 'Save bill' : 'Add items to continue'}
              </Button>
            </div>
          </section>
        </aside>
      </div>

      {/* Phone/tablet: floating checkout bar so the total is always visible while browsing the menu */}
      {cart.itemCount > 0 && (
        <button
          type="button"
          onClick={() => document.getElementById(ready ? 'cart' : 'payer')?.scrollIntoView()}
          className="fixed inset-x-4 bottom-24 z-10 flex animate-pop-in items-center justify-between rounded-full bg-espresso-900 py-2 pr-2 pl-5 text-cream-50 shadow-soft lg:hidden"
        >
          <span className="text-sm font-semibold">
            {cart.itemCount} item{cart.itemCount === 1 ? '' : 's'} ·{' '}
            <span className="tabular">{formatCurrency(total)}</span>
          </span>
          <span className="rounded-full bg-cream-50 px-4 py-2 text-sm font-medium text-espresso-900">{ready ? 'Review bill' : 'Choose checkout'}</span>
        </button>
      )}
    </>
  )
}
