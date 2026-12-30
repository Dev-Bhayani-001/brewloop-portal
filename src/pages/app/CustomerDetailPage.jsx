import { isRewardReady } from '../../features/offers/offersEngine'
import { ReceiptClaims } from '../../features/billing/receiptClaims'
import { useContext, useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Cake,
  CreditCard,
  Gift,
  Mail,
  Pencil,
  Phone,
  ReceiptText,
  Sparkles,
  Users,
} from 'lucide-react'

import { billingApi, customersApi } from '../../services/apiClient'
import Avatar from '../../components/Avatar'
import Badge from '../../components/Badge'
import Button from '../../components/Button'
import EmptyState from '../../components/EmptyState'
import LoyaltyCard from '../../components/LoyaltyCard'
import Modal from '../../components/Modal'
import StampProgress from '../../components/StampProgress'
import {
  selectSession,
  selectMayBill,
  selectCurrentBusiness,
  selectLookups,
  selectOffers,
} from '../../app/selectors'
import PrintCardButton from '../../features/customers/PrintCardButton'
import { EditCustomerModal } from '../../features/customers/AddCustomerModal'
import { describeReward, describeRule } from '../../features/offers/offersEngine'
import { useCustomerLoyalty } from '../../hooks/useCustomerLoyalty'
import { formatCurrency, formatDate, formatDateTime } from '../../utils/format'

const REWARD_STATUS_TONE = { available: 'accent', redeemed: 'success', cancelled: 'neutral' }

function ClaimReplacement({ id }) {
  const claims = useContext(ReceiptClaims)
  const [open, setOpen] = useState(false)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  async function replace() {
    setBusy(true)
    try {
      const { claimCode } = await customersApi.replaceClaim(id)
      claims.remember(id, claimCode)
      setMessage('Private code for the next 15 minutes · ' + claimCode)
    } catch (error) {
      setMessage(error.message)
    } finally {
      setBusy(false)
    }
  }
  return <>
    <Button variant="ghost" onClick={() => { setMessage(''); setOpen(true) }}>Replace claim code</Button>
    <Modal open={open} onClose={() => setOpen(false)} title="Replace a lost counter code?">
      {message ? <p role="status" className="break-words">{message}</p> : <>
        <p className="mb-4">Confirm the guest’s phone and purchase first. This invalidates their previous code. Linked wallets cannot be reassigned.</p>
        <Button loading={busy} onClick={replace}>Issue replacement</Button>
      </>}
    </Modal>
  </>
}

export default function CustomerDetailPage() {
  const { customerId } = useParams()
  const loyalty = useCustomerLoyalty(customerId)
  const business = useSelector(selectCurrentBusiness)
  const offers = useSelector(selectOffers)
  const lookups = useSelector(selectLookups)
  const session = useSelector(selectSession)
  const manager = session?.role === 'manager'
  const mayEdit = manager || session?.user?.canEditCustomers !== false
  const mayBill = useSelector(selectMayBill)
  const [cursor, setCursor] = useState(null)
  const page = cursor?.id === customerId ? cursor.page : 1
  const [response, setResponse] = useState(null)
  const key = customerId + '/' + page
  const history = response?.key === key ? response : null
  const bills = history?.items ?? []
  useEffect(() => {
    let current = true
    billingApi.getBills({ customerId, filter: 'all', page, limit: 15 })
      .then(data => { if (current) setResponse({ ...data, key }) })
      .catch(() => { if (current) setResponse({ key, failed: true }) })
    return () => { current = false }
  }, [customerId, page, key])
  const [showCard, setShowCard] = useState(false)
  const [editing, setEditing] = useState(false)

  if (!loyalty) {
    return (
      <EmptyState
        icon={Users}
        title="Customer not found"
        description="They may have been removed or belong to another business."
        action={<Button to="/customers">Back to customers</Button>}
      />
    )
  }

  const { customer, card, offerProgress, availableRewards, rewardHistory } = loyalty
  const offersById = Object.fromEntries(offers.map((offer) => [offer.id, offer]))
  const visits = history?.activeCount
  const spend = history?.activeTotal
  return (
    <>
      <Link to="/customers" className="mb-4 inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-sm font-semibold text-espresso-500 hover:bg-white hover:text-espresso-900">
        <ArrowLeft className="size-4" /> Customers
      </Link>

      <header className="mb-6 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Avatar name={customer.name} size="lg" />
          <div>
            <h1 className="display-title text-[40px] leading-none sm:text-[44px]">{customer.name}</h1>
            <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-espresso-500">
              <span className="inline-flex items-center gap-1.5">
                <Phone className="size-3.5" /> {customer.phone}
              </span>
              {customer.email && (
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="size-3.5" /> {customer.email}
                </span>
              )}
              {customer.birthday && (
                <span className="inline-flex items-center gap-1.5">
                  <Cake className="size-3.5" />
                  {new Date(customer.birthday).toLocaleDateString('en-IN', { day: 'numeric', month: 'long' })}
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {manager && <Button variant="secondary" to={'/activity?customer=' + customer.id}>Activity history</Button>}
          {manager && <ClaimReplacement key={customer.id} id={customer.id} />}
          {mayEdit && <Button variant="ghost" icon={Pencil} onClick={() => setEditing(true)}>
            Edit
          </Button>}
          <Button variant="secondary" icon={CreditCard} onClick={() => setShowCard(true)}>
            Card
          </Button>
          {mayBill && <Button variant="accent" icon={ReceiptText} to={`/bills/new?customer=${customer.id}`}>
            New bill
          </Button>}
        </div>
      </header>

      {availableRewards.length > 0 && (
        <section className="mb-6 overflow-hidden rounded-3xl bg-tint-blush shadow-soft">
          <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-roast-500">
              <Gift className="size-6" />
            </span>
            <div className="flex-1">
              <p className="display-title text-[22px] leading-tight">
                {availableRewards.length === 1 ? 'Reward ready to redeem' : `${availableRewards.length} rewards ready`}
              </p>
              <p className="text-sm text-espresso-700">
                {availableRewards.map((reward) => describeReward(offersById[reward.offerId], lookups)).join(' · ')}
              </p>
            </div>
            {mayBill && <Button variant="primary" to={`/bills/new?customer=${customer.id}&reward=${availableRewards[0].id}`}>
              Redeem on a bill
            </Button>}
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ['Active bills', visits ?? '—'],
              ['Total spend', spend == null ? '—' : formatCurrency(spend)],
              ['Avg. bill', visits ? formatCurrency(spend / visits) : '—'],
              ['Voids', visits == null ? '—' : history.total - visits],
            ].map(([label, value]) => (
              <div key={label} className="card p-4">
                <p className="text-[13px] font-medium text-espresso-500">{label}</p>
                <p className="tabular display-title mt-1 truncate text-[30px] leading-none">{value}</p>
              </div>
            ))}
          </section>

          <section className="card">
            <header className="flex items-center gap-2 border-b border-cream-200 px-5 py-4">
              <Sparkles className="size-4 text-roast-500" />
              <h2 className="display-title text-[22px] leading-tight">Offer progress</h2>
            </header>
            {offerProgress.length ? (
              <ul className="divide-y divide-cream-200">
                {offerProgress.map(({ offer, count, threshold }) => (
                  <li key={offer.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="font-medium">{offer.name}</p>
                      <p className="text-[13px] text-espresso-500">{describeRule({ ...offer, threshold }, lookups)}</p>
                    </div>
                    <div className="flex flex-col items-start gap-1.5 sm:items-end">
                      <StampProgress count={count} threshold={threshold} size="sm" />
                      <p className="text-xs text-espresso-500">
                        {threshold - count} more {offer.ruleType === 'bill_count' ? 'visit' : 'item'}
                        {threshold - count === 1 ? '' : 's'} to unlock
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState icon={Sparkles} title="No live offers" description="A manager can set offers up under Offers." />
            )}
          </section>

          <section className="card">
            <header className="border-b border-cream-200 px-5 py-4">
              <h2 className="display-title text-[22px] leading-tight">Visit history</h2>
            </header>
            {history?.totalPages > 1 && <div className="flex items-center justify-between px-4 py-2">
              <Button size="sm" disabled={page === 1} onClick={() => setCursor({ id: customerId, page: page - 1 })}>Previous</Button>
              {page} / {history.totalPages}
              <Button size="sm" disabled={page === history.totalPages} onClick={() => setCursor({ id: customerId, page: page + 1 })}>Next</Button>
            </div>}
            {!history ? <p className="p-5">Loading receipts…</p> : history.failed ? <p role="alert" className="p-5">Receipt history unavailable.</p> : bills.length ? (
              <ul className="divide-y divide-cream-200">
                {bills.map((bill) => (
                  <li key={bill.id} className="flex items-start justify-between gap-4 px-5 py-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{formatDateTime(bill.createdAt)}</p>
                      <p className="truncate text-[13px] text-espresso-500">
                        {(bill.lines || bill.items || []).map((line) => `${line.quantity}× ${line.name}`).join(', ')}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className={`tabular text-sm font-semibold ${bill.status === 'void' ? 'text-espresso-400 line-through' : ''}`}>
                        {formatCurrency(bill.total)}
                      </p>
                      {!!bill.refunds?.length && <Badge tone="neutral">{bill.total ? 'Partial refund' : 'Refunded'}</Badge>}
                      {bill.status === 'void' && <Badge tone="danger">Void</Badge>}
                      {bill.discount > 0 && bill.status === 'active' && <Badge tone="success">Reward used</Badge>}
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState icon={ReceiptText} title="No visits yet" description="Their first bill will show up here." />
            )}
          </section>
        </div>

        <aside className="space-y-6">
          <LoyaltyCard
            business={business}
            customerName={customer.name}
            cardNumber={card.cardNumber}
            memberSince={formatDate(customer.createdAt)}
            compact
          />

          <section className="card">
            <header className="border-b border-cream-200 px-5 py-4">
              <h2 className="display-title text-[22px] leading-tight">Reward history</h2>
            </header>
            {rewardHistory.length ? (
              <ul className="divide-y divide-cream-200">
                {rewardHistory.slice(0, 8).map((reward) => (
                  <li key={reward.id} className="flex items-center justify-between gap-3 px-5 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{offersById[reward.offerId]?.name}</p>
                      <p className="text-xs text-espresso-500">Earned {formatDate(reward.createdAt)}</p>
                    </div>
                    <Badge tone={REWARD_STATUS_TONE[reward.status]}>{reward.status === 'available' && !isRewardReady(reward) ? 'Unlocks tomorrow' : reward.status}</Badge>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-5 py-6 text-sm text-espresso-500">Nothing earned yet.</p>
            )}
          </section>
        </aside>
      </div>

      {mayEdit && editing && <EditCustomerModal customer={customer} onClose={() => setEditing(false)} />}
      <Modal
        open={showCard}
        onClose={() => setShowCard(false)}
        title="Loyalty card"
        description="Customers can screenshot this, or you can print it."
        footer={
          <PrintCardButton customerId={customer.id} />
        }
      >
        <LoyaltyCard
          business={business}
          customerName={customer.name}
          cardNumber={card.cardNumber}
          memberSince={formatDate(customer.createdAt)}
        />
      </Modal>
    </>
  )
}
