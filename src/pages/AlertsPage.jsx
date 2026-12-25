import { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import { useSearchParams } from 'react-router-dom'
import { RefreshCw, ShieldAlert, ShieldCheck, ArrowUpRight } from 'lucide-react'
import { selectSession } from '../app/selectors'
import Button from '../components/Button'
import PageHeader from '../components/PageHeader'
import { apiClient } from '../services/apiClient'
import { describeAlert } from '../utils/alerts'

const filters = { open: 'Open', acknowledged: 'In review', resolved: 'Resolved' }
const time = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata',
})

function Incident({ alert, admin, pending, onReview }) {
  const { title, guidance } = describeAlert(alert.rule)
  const open = alert.state === 'open'
  const done = alert.state === 'resolved'
  const Icon = done ? ShieldCheck : ShieldAlert
  const evidence = (admin ? '/admin' : '') + '/activity?alert=' + alert.id
  return (
    <article className="card p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <span className={'grid size-10 shrink-0 place-items-center rounded-full ' + (open ? 'bg-tint-blush' : 'bg-tint-sage')}>
          <Icon className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1 wrap-anywhere">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg leading-tight font-semibold">{title}</h2>
            <span className="text-xs opacity-75">Last event · {time.format(new Date(alert.lastAt))}</span>
          </div>
          <p className="mt-1 text-sm">
            {admin && <strong>{alert.cafe || 'Platform'} · </strong>}
            {alert.rule === 'failed_logins' && alert.operator && 'Account targeted · '}
            {alert.operator || 'Unverified attempts'} · {alert.hits} events
          </p>
        </div>
      </div>
      <div className="my-4 rounded-2xl bg-black/5 px-4 py-3 text-sm dark:bg-white/5">
        <p className="font-medium">Triggered by {alert.threshold} events within {alert.minutes} minutes</p>
        <p className="mt-1 opacity-80">{guidance}</p>
        {alert.reviewedAt && <p className="mt-2 text-xs opacity-75">
          {done ? 'Resolved' : 'Acknowledged'} by {alert.reviewer || 'Reviewer'} · {time.format(new Date(alert.reviewedAt))}
        </p>}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="secondary" iconRight={ArrowUpRight} to={evidence}>
          View {alert.examples < alert.hits ? 'latest ' : ''}{alert.examples} events
        </Button>
        <div className="flex flex-wrap gap-2 sm:ml-auto">
          {open && <Button disabled={pending} onClick={() => onReview(alert, 'acknowledged')}>Acknowledge</Button>}
          {!done && <Button variant={open ? 'ghost' : 'primary'} disabled={pending}
            onClick={() => onReview(alert, 'resolved')}>Resolve</Button>}
        </div>
      </div>
    </article>
  )
}

export default function AlertsPage() {
  const session = useSelector(selectSession)
  const admin = session.role === 'platform_admin'
  const [params, setParams] = useSearchParams()
  const state = Object.hasOwn(filters, params.get('state')) ? params.get('state') : 'open'
  const page = Math.max(1, Number.parseInt(params.get('page'),10) || 1)
  const [revision, setRevision] = useState(0)
  const [result, setResult] = useState(null)
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState('')
  const key = [session.userId,state,page,revision].join('/')
  const current = result?.key === key ? result : null

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    apiClient('/alerts?' + new URLSearchParams({ state, page }), { signal })
      .then(data => { if (!signal.aborted) setResult({ key, ...data }) })
      .catch(() => { if (!signal.aborted) setResult({ key, error: true }) })
    return () => controller.abort()
  }, [state, page, key])

  function refresh() {
    setRevision(value => value + 1)
    window.dispatchEvent(new Event('brewloop-alerts-changed'))
  }

  async function review(alert, next) {
    setPending(true)
    try {
      await apiClient('/alerts/' + alert.id + '/review', {
        method: 'POST', body: { state: next, hits: alert.hits },
      })
      setMessage(next === 'resolved' ? 'Alert resolved.' : 'Alert moved to In review.')
      if (current?.items?.length === 1 && page > 1) setParams({ state, page: page - 1 })
    } catch {
      setMessage('Could not update this alert. Check the latest events before trying again.')
    } finally {
      setPending(false)
      refresh()
    }
  }

  return <>
    <PageHeader eyebrow={admin ? 'Platform' : 'Manage'} title="Security alerts"
      description={(admin ? 'All cafés and platform accounts' : 'Activity at your café') + ' · Times in India'}
      actions={<Button variant="secondary" icon={RefreshCw} onClick={refresh}>Refresh</Button>} />
    <div className="mb-5 flex flex-wrap gap-1" role="group" aria-label="Alert status">
      {Object.entries(filters).map(([value,label]) =>
        <Button key={value} size="sm" variant={state === value ? 'primary' : 'ghost'}
          aria-pressed={state === value} disabled={pending}
          onClick={() => { setMessage(''); setParams({ state: value }) }}>{label}</Button>)}
    </div>
    <p role="status" className="mb-3 text-sm">{message}</p>
    {!current ? <p role="status">Loading alerts…</p> :
      current.error ? <p role="alert" className="card p-6">Alerts unavailable. Refresh to try again.</p> :
      !current.items.length ? <div className="card grid justify-items-center gap-3 px-6 py-12 text-center">
        <ShieldCheck className="size-8" />
        <h2 className="font-semibold">{state === 'open' ? 'No open alerts' : 'No alerts in this view'}</h2>
        <p className="text-sm opacity-75">Check activity history for individual events.</p>
        <Button variant="secondary" to={admin ? '/admin/activity' : '/activity'}>Activity history</Button>
      </div> :
      <div className="grid gap-4">{current.items.map(alert =>
        <Incident key={alert.id} alert={alert} admin={admin} pending={pending} onReview={review} />)}</div>}
    <div className="mt-5 flex gap-2">
      {page > 1 && <Button variant="secondary" onClick={() => setParams({ state, page: page - 1 })}>Newer alerts</Button>}
      {current?.more && <Button onClick={() => setParams({ state, page: page + 1 })}>Older alerts</Button>}
    </div>
  </>
}
