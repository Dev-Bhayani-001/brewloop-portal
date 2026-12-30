import { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import { Link, useSearchParams } from 'react-router-dom'
import { Download, RefreshCw, ReceiptText, Gift, Users, History } from 'lucide-react'
import Button from '../components/Button'
import PageHeader from '../components/PageHeader'
import { selectSession } from '../app/selectors'
import { apiClient } from '../services/apiClient'
import { money } from '../features/inventory/costs'
import { activityCsv, eventTitle, detailValue, resources } from '../utils/activity'

const labels = { alert: 'Alert evidence', actor: 'Employee', bill: 'Bill', customer: 'Customer', request: 'Related changes', cafe: 'Café' }
const indiaTime = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'medium', timeZone: 'Asia/Kolkata' })

function exportPage(items) {
  const url = URL.createObjectURL(new Blob(['\ufeff',activityCsv(items)], { type:'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'brewloop-activity.csv'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function Event({ row, admin, filter }) {
  const Icon = ({ bills: ReceiptText, rewards: Gift, customers: Users })[row.resource] || History
  const payment = ['paid', 'refunded', 'reconciled'].includes(row.action) && row.resource === 'bills'
  const value = payment && row.details.payments
    ? Object.values(row.details.payments).reduce((n, part) => n + part, 0) / 100 : row.details.total
  function display(key, v) {
    if (!payment) return detailValue(v)
    if (['amount','opening'].includes(key)) return money(v / 100)
    if (['payments','expected','counted'].includes(key)) {
      return Object.entries(v).map(([method, amount]) => method.toUpperCase() + ' ' + money(amount / 100)).join(' · ')
    }
    if (key === 'lines') return v.map(l => l.quantity + ' × ' + l.itemId).join(', ')
    return detailValue(v)
  }
  const attention = ['denied','OTP failed','unknown sign-in failed','voided','refunded','removed','sign-in failed','revoked'].includes(row.action)
  return <details className="group p-4 sm:p-5">
    <summary className="flex cursor-pointer list-none items-start gap-3">
      <span className={'mt-1 grid size-9 shrink-0 place-items-center rounded-full ' + (attention ? 'bg-tint-blush' : 'bg-tint-sage')}><Icon className="size-4" /></span>
      <div className="min-w-0 flex-1 wrap-anywhere">
        <div className="flex flex-wrap items-center justify-between gap-x-3">
          <h2 className="font-semibold">{eventTitle(row)} {row.details.label && '· ' + row.details.label}</h2>
          <time className="text-xs opacity-70" dateTime={row.at}>{indiaTime.format(new Date(row.at))}</time>
        </div>
        <p className="mt-1 text-sm opacity-80">{row.actor || (row.action === 'sign-in failed' ? 'Unverified attempt' : 'System or unassigned')}
          {row.role && ' · ' + row.role.replaceAll('_',' ')}{admin && ' · ' + (row.cafe || 'Platform')}
        </p>
        <div className="mt-2 flex flex-wrap gap-2 text-xs">
          {value != null && <strong>₹{Number(value).toLocaleString('en-IN',{minimumFractionDigits:2})}</strong>}
          <span className="font-mono opacity-75">#{row.subjectId.slice(0,8)}</span>
          {row.imported && <span>From existing bill</span>}
        </div>
      </div>
      <span aria-hidden="true" className="text-lg group-open:rotate-45">+</span>
    </summary>
    <div className="mt-4 rounded-2xl bg-black/5 p-4 text-sm dark:bg-white/5">
      <dl className="grid gap-2 wrap-anywhere">
        {Object.entries({ event:row.id, record:row.subjectId, operator:row.actorId, customer:row.customerId,
          bill:row.billId, request:row.requestId, ...row.details }).filter(([,v]) => v != null).map(([key,v]) =>
          <div key={key} className="grid gap-1 sm:grid-cols-[9rem_1fr]">
            <dt className="capitalize opacity-70">{key.replaceAll('_',' ')}</dt><dd>{display(key,v)}</dd>
          </div>)}
      </dl>
      <div className="mt-4 flex flex-wrap gap-3 text-xs font-semibold underline underline-offset-4">
        {row.actorId && <button onClick={() => filter('actor',row.actorId)}>Same operator</button>}
        {row.requestId && <button onClick={() => filter('request',row.requestId)}>All related changes</button>}
        {row.customerId && <button onClick={() => filter('customer',row.customerId)}>Customer history</button>}
        {admin && row.cafeId && <button onClick={() => filter('cafe',row.cafeId)}>Only this café</button>}
        {!admin && row.billId && <Link to={'/bills?bill=' + row.billId}>Open original bill →</Link>}
        {!admin && row.customerId && <Link to={'/customers/' + row.customerId}>Open customer →</Link>}
      </div>
    </div>
  </details>
}

export default function ActivityPage() {
  const session = useSelector(selectSession)
  const admin = session.role === 'platform_admin'
  const [params, setParams] = useSearchParams()
  const [exportState, setExportState] = useState('')
  const [revision, setRevision] = useState(0)
  const [result, setResult] = useState(null)
  const query = params.toString()
  const key = [session.userId,query,revision].join('/')
  const page = result?.key === key ? result : { loading: true }
  const items = page.items ?? []
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    apiClient('/activity?' + query,{signal}).then(data => {
      if (!signal.aborted) setResult({ key, ...data })
    }).catch(() => { if (!signal.aborted) setResult({ key, error: true }) })
    return () => controller.abort()
  },[key,query])

  async function savePage() {
    setExportState('saving')
    try {
      await apiClient('/activity/export', { method: 'POST', body: { ids: items.map(row => row.id) } })
      exportPage(items)
      setExportState('')
    } catch {
      setExportState('failed')
    }
  }

  function apply(event) {
    event.preventDefault()
    const updated = new URLSearchParams(params)
    updated.delete('before')
    for (const [name,value] of new FormData(event.currentTarget)) {
      if (value.trim()) updated.set(name,value.trim())
      else updated.delete(name)
    }
    setParams(updated)
  }
  function filter(name,id) {
    const next = new URLSearchParams()
    if (params.has('cafe')) next.set('cafe',params.get('cafe'))
    next.set(name,id)
    setParams(next)
    window.scrollTo(0,0)
  }
  return <>
    <PageHeader eyebrow={admin ? 'Platform' : 'Manage'} title="Activity history"
      description={(admin ? 'All cafés and platform accounts' : 'Activity at your café') + ' · Times in India · Newest first'}
      actions={<>
        <Button variant="secondary" icon={RefreshCw} onClick={() => setRevision(n => n + 1)}>Refresh</Button>
        <Button icon={Download} loading={exportState === 'saving'} disabled={!items.length} onClick={savePage}>Export page</Button>
      </>} />
    {exportState === 'failed' && <p role="alert" className="mb-4">Export unavailable. Refresh the page and try again.</p>}
    {params.has('alert') && <Link className="mb-4 inline-block text-sm underline" to={admin ? '/admin/alerts' : '/alerts'}>← Security alerts</Link>}
    <form key={key} onSubmit={apply} className="card mb-5 grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-4">
      <label className="min-w-0 text-sm">Search<input type="search" name="q" maxLength={100} className="field-input mt-1" defaultValue={params.get('q') || ''} placeholder="Operator, action or ID" /></label>
      <label className="min-w-0 text-sm">Record type<select name="resource" defaultValue={params.get('resource') || ''} className="field-input mt-1">
        <option value="">All records</option>
        {Object.entries(resources).map(([value,label]) => <option key={value} value={value}>{label}</option>)}
      </select></label>
      {['from','to'].map(name => <label key={name} className="min-w-0 text-sm capitalize">{name}
        <input name={name} type="date" defaultValue={params.get(name) || ''} className="field-input mt-1 min-w-0" />
      </label>)}
      <div className="col-span-full flex flex-wrap items-center gap-2">
        <Button type="submit">Apply filters</Button>
        <Button variant="ghost" onClick={() => { setParams({}); setRevision(n => n + 1) }}>Clear all</Button>
        {Object.entries(labels).map(([name,label]) => params.has(name) && <button type="button" className="rounded-full bg-tint-sand px-3 py-2 text-xs" key={name}
          onClick={() => { const p = new URLSearchParams(params); p.delete(name); p.delete('before'); setParams(p) }}>
          {label} · {params.get(name).slice(0,8)} ×</button>)}
      </div>
    </form>
    {page.loading ? <p role="status">Loading activity…</p> : page.error ?
      <p role="alert">Unable to load activity. Check your filters and date range or refresh.</p> :
      <section className="card divide-y divide-current/10">
        {!items.length && <p className="p-8 text-center">No recorded activity matches these filters.</p>}
        {items.map(row => <Event key={row.id} row={row} admin={admin} filter={filter} />)}
        <footer className="flex flex-wrap items-center justify-between gap-2 p-4">
          <span className="text-sm">{items.length} events on this page</span>
          {params.has('before') && <Button variant="secondary" onClick={() => {
            const p = new URLSearchParams(params); p.delete('before'); setParams(p); window.scrollTo(0,0)
          }}>Newest</Button>}
          {page.next && <Button onClick={() => { setParams({...Object.fromEntries(params),before:page.next}); window.scrollTo(0,0) }}>Older events →</Button>}
        </footer>
      </section>}
  </>
}
