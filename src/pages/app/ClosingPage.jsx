import { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { Printer, RefreshCw, ChevronLeft, ChevronRight } from 'lucide-react'
import { selectCurrentBusiness } from '../../app/selectors'
import Button from '../../components/Button'
import PageHeader from '../../components/PageHeader'
import PrintCopy from '../../components/PrintCopy'
import { money } from '../../features/inventory/costs'
import Register from '../../features/billing/Register'
import { billingApi } from '../../services/apiClient'

const indiaDay = date => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata' }).format(date)
const dayLabel = day => new Date(day + 'T00:00Z').toLocaleDateString('en-IN', { dateStyle: 'medium', timeZone: 'UTC' })
const shift = (day, n) => new Date(Date.parse(day) + n * 86400000).toISOString().slice(0, 10)

function Panel({ title, children }) {
  return <section className="card min-w-0 space-y-3 p-5 print:break-inside-avoid print:border print:p-3">
    <h2 className="display-title text-2xl">{title}</h2>
    {children}
  </section>
}

function Figure({ label, value }) {
  return <div className="flex flex-wrap justify-between gap-x-3 gap-y-1 text-sm">
    <span>{label}</span><strong className="tabular">{value}</strong>
  </div>
}

function Report({ report: r, cafe, refresh }) {
  const fullyPriced = r.priced === r.units && r.units > 0 && r.ingredients != null
  return <div className="space-y-4 wrap-anywhere print:space-y-2">
    <header className="rounded-3xl bg-espresso-900 p-6 text-cream-50 sm:p-8 print:border print:p-3">
      <p className="text-sm">{cafe.name} · {dayLabel(r.day)} · Daily closing</p>
      <div className="my-5 flex flex-wrap items-end justify-between gap-5 print:my-2">
        <div>
          <p className="text-sm">Net sales</p>
          <p className="display-title tabular mt-1 text-4xl sm:text-5xl">{money(r.net)}</p>
        </div>
        <dl className="flex flex-wrap gap-6">
          {[[r.bills, 'Bills'], [r.customers, 'Known customers'], [r.bills ? money(r.net / r.bills) : '—', 'Average bill']].map(([n, label]) =>
            <div key={label}><dt className="text-xs">{label}</dt><dd className="tabular mt-1 text-xl">{n}</dd></div>)}
        </dl>
      </div>
      <p className="text-xs opacity-80">Updated {new Date(r.generatedAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' })} IST · Later voids revise the original day.</p>
    </header>
    {r.register && <Register report={r} refresh={refresh} />}
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 print:grid-cols-2 print:gap-2">
      <Panel title="Sales breakdown">
        <Figure label="Gross sales" value={money(r.gross)} />
        <Figure label={`Reward discounts (${r.redemptions})`} value={money(r.discounts)} />
        <Figure label="Refunds on these sales" value={money(r.saleRefunds)} />
        <hr className="opacity-20" />
        <Figure label="Net sales" value={money(r.net)} />
        <Figure label={`Excluded voids (${r.voidCount})`} value={money(r.voidTotal)} />
        <p className="text-xs opacity-75">Refunds revise the original sale date. Payment reconciliation shows the day funds were returned.</p>
      </Panel>
      <Panel title="Cost & margin">
        <Figure label={`Recipe costs · ${r.priced} of ${r.units} units${r.priced !== r.units ? ' priced' : ''}`} value={money(r.ingredients)} />
        <Figure label="Estimated gross profit" value={fullyPriced ? money(r.net - r.ingredients) : '—'} />
        {r.units > r.priced && <p className="rounded-xl bg-tint-sand p-3 text-sm">Profit unavailable. {r.units - r.priced} units lacked recipe costs at checkout.</p>}
        <Figure label="Recorded waste cost" value={money(r.waste)} />
        {r.unpricedWaste > 0 && <p className="text-xs">{r.unpricedWaste} waste entries without prices excluded.</p>}
        <Figure label="Stock purchases" value={money(r.purchases)} />
        <p className="text-xs opacity-75">Gross profit deducts recipe costs only. Purchases, waste and overhead are separate.</p>
      </Panel>
      <Panel title="Sales by operator">
        {!r.staff.length && <p className="text-sm">No active bills for this day.</p>}
        {r.staff.map(person => <Figure key={person.created_by} label={`${person.name || 'Former member'} · ${person.bills} ${person.bills === 1 ? 'bill' : 'bills'}`} value={money(person.sales)} />)}
      </Panel>
      <Panel title="Voids processed">
        <p className="text-xs opacity-75">Cancellations made on {dayLabel(r.day)}, including bills from earlier dates.</p>
        {!r.cancellations.length && <p className="text-sm">No cancellations recorded.</p>}
        {r.cancellations.map(row => <div key={row.id}>
          <Figure label={`#${row.id.slice(0, 8)} · sold ${dayLabel(indiaDay(new Date(row.created_at)))}`} value={money(row.total)} />
          <p className="text-xs opacity-75">{row.void_reason}</p>
        </div>)}
      </Panel>
    </div>
    <Panel title="Restock now">
      <p className="text-xs opacity-75">Current balances at report time, even when reviewing an earlier day.</p>
      {!r.restock.length && <p className="text-sm">No tracked ingredients at or below refill level.</p>}
      {r.restock.map(item => <Figure key={item.name}
        label={item.name + ' · ' + (item.balance === 0 ? 'Out of stock' : item.balance <= item.critical ? 'Critical' : 'Refill')}
        value={`${item.balance} ${item.unit} · minimum ${item.minimum}`} />)}
      <Link className="inline-block text-sm font-semibold underline print:hidden" to="/inventory">Open inventory →</Link>
    </Panel>
  </div>
}

export default function ClosingPage() {
  const cafe = useSelector(selectCurrentBusiness)
  const today = indiaDay(new Date())
  const [day, setDay] = useState(today)
  const [revision, setRevision] = useState(0)
  const [result, setResult] = useState(null)
  const ready = result?.day === day && result.revision === revision
  const refresh = () => setRevision(n => n + 1)
  const reportView = ready && result.data && <Report key={day + revision} report={result.data} cafe={cafe} refresh={refresh} />
  useEffect(() => {
    let current = true
    billingApi.closing(day)
      .then(data => { if (current) setResult({ day, revision, data }) })
      .catch(() => { if (current) setResult({ day, revision, failed: true }) })
    return () => { current = false }
  }, [day, revision])

  return <>
    <PageHeader title="Daily closing" eyebrow="Manager" description="Review one trading day from midnight to midnight in India."
      actions={<Button icon={Printer} disabled={!reportView} onClick={() => window.print()}>Print or save PDF</Button>} />
    <div className="mb-5 flex flex-wrap items-center gap-2">
      <Button size="icon" variant="secondary" aria-label="Previous day" disabled={day <= '0001-01-01'} icon={ChevronLeft} onClick={() => setDay(shift(day,-1))} />
      <input type="date" className="field-input max-w-44" aria-label="Trading day" min="0001-01-01" max={today} value={day}
        onChange={event => { if (event.target.value && event.target.validity.valid) setDay(event.target.value) }} />
      <Button size="icon" variant="secondary" aria-label="Next day" icon={ChevronRight} disabled={day >= today} onClick={() => setDay(shift(day,1))} />
      <Button variant="ghost" onClick={() => setDay(today)}>Today</Button>
      <Button icon={RefreshCw} variant="secondary" onClick={refresh}>Refresh</Button>
    </div>
    {!ready && <p role="status">Loading daily totals…</p>}
    {ready && result.failed && <p role="alert">Couldn’t load this day. Check your connection and refresh.</p>}
    {reportView}
    {reportView && <PrintCopy>{reportView}</PrintCopy>}
  </>
}
