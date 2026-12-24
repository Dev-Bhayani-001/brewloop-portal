import { useEffect, useState } from 'react'
import { useDispatch } from 'react-redux'
import { useSearchParams } from 'react-router-dom'
import { apiClient, authApi } from '../../services/apiClient'
import { access, localMail } from '../../features/auth/access'
import { accessUpdated } from '../../features/auth/authSlice'
import PageHeader from '../../components/PageHeader'
import Button from '../../components/Button'
import SegmentedControl from '../../components/SegmentedControl'
import { formatCurrency } from '../../utils/format'
import { PLANS } from '../../utils/planFeatures'

const date = time => new Date(time).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' })

export default function SubscriptionPage() {
  const [params] = useSearchParams()
  const [term, setTerm] = useState(params.get('term') === 'annual' ? 'annual' : 'monthly')
  const [info, setInfo] = useState(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [verificationSent, setVerificationSent] = useState(false)
  const [revision, setRevision] = useState(0)
  const dispatch = useDispatch()
  useEffect(() => {
    let live = true
    let request = 0
    function refresh() {
      const current = ++request
      Promise.all([apiClient('/subscriptions'), authApi.getMe()]).then(([data, user]) => {
        if (!live || current !== request) return
        dispatch(accessUpdated(user))
        setInfo({ ...data, plan: user.business.plan, now: Date.now() })
      }).catch(() => { if (live && current === request) setInfo(false) })
    }
    refresh()
    const timer = setInterval(refresh, 60000)
    window.addEventListener('focus', refresh)
    return () => { live = false; clearInterval(timer); window.removeEventListener('focus', refresh) }
  }, [revision, dispatch])

  function reload() {
    setInfo(null)
    setRevision(n => n + 1)
  }
  if (info === null) return <p role="status">Checking subscription…</p>
  if (!info) return <p role="alert">Could not load your plan. <Button onClick={reload}>Retry</Button></p>
  const pending = info.history.find(row => row.status === 'pending')
  const remaining = Date.parse(info.until) - info.now
  const active = remaining > 0
  async function verify() {
    setBusy(true)
    try {
      await access.verify()
      setVerificationSent(true)
      setMessage('')
    } catch (error) {
      setMessage(error.message)
    } finally {
      setBusy(false)
    }
  }
  async function submit() {
    setBusy(true)
    try {
      if (pending) await apiClient('/subscriptions/' + pending.id, { method: 'DELETE' })
      else await apiClient('/subscriptions', { method: 'POST', body: { term, amountInr: info.prices[term] } })
      setMessage(pending ? 'Request withdrawn.' : '')
    } catch (error) {
      setMessage(error.message)
    } finally {
      setBusy(false)
      reload()
    }
  }
  return <>
    <PageHeader eyebrow="Manage" title="Subscription" description="Pilot terms for this café" actions={<Button variant="secondary" onClick={reload}>Refresh</Button>} />
    <div className="grid gap-5 lg:grid-cols-2">
      <section className="tone-moss wallet-surface rounded-3xl p-7 text-cream-50">
        <p className="text-sm">Current plan</p>
        <h2 className="my-4 font-display text-5xl">{PLANS[info.plan].label}</h2>
        {active ? <p>Gold access ends {date(info.until)} IST. Your café then returns to Silver with cards and rewards intact.</p>
          : <p>{info.base === 'silver' ? 'Free digital loyalty cards, branding, rewards and staff access.' : 'This plan is managed by BrewLoop.'}</p>}
        <Button className="mt-6" variant="accent" to={info.plan === 'silver' ? '/pricing' : '/analytics'}>{info.plan === 'silver' ? 'Compare plans' : 'Open analytics'}</Button>
      </section>
      <section className="card space-y-4 p-6">
        <h2 className="font-display text-3xl">{pending ? 'Awaiting approval' : 'Gold pilot'}</h2>
        {pending ? <p role="status">Gold · {pending.term} · {formatCurrency(pending.amountInr)}</p>
          : info.base !== 'silver' ? <p>Your plan already includes analytics.</p>
          : !info.enabled ? <p>New requests are currently closed.</p>
          : remaining > 7 * 86400000 ? <p>You can request another term in the final seven days.</p>
          : !info.verified ? <>
            <p>Verify your work email to request {term} Gold.</p>
            <Button onClick={verify} loading={busy}>Send verification</Button>
            {localMail && <a className="ml-3 text-sm underline" href="/inbox" target="_blank" rel="noreferrer">Local inbox</a>}
          </>
          : <><SegmentedControl label="Gold term" value={term} onChange={setTerm}
            options={[{value:'monthly',label:'Monthly'}, {value:'annual',label:'Annual'}]} />
            <p>Unlock revenue, reward and ROI reports for {term === 'annual' ? 'one year' : 'one month'}.</p>
            <Button loading={busy} onClick={submit}>Request Gold · {formatCurrency(info.prices[term])}</Button></>}
        {pending && <Button loading={busy} variant="secondary" onClick={submit}>Withdraw request</Button>}
        <p className="text-sm opacity-75">Indicative price only. No online payment or auto-renewal. Approved terms begin on approval or at the end of an existing term, whichever is later.</p>
        <p role="status" className="text-sm font-medium">{message ||
          (verificationSent && !info.verified && 'Check your inbox and confirm your email. Return here and refresh.')}</p>
      </section>
    </div>
    {!!info.history.length && <section className="card mt-6 divide-y divide-current/10 p-5">
      <h2 className="pb-4 font-display text-2xl">Recent requests</h2>
      {info.history.map(row => <div key={row.id} className="flex flex-wrap justify-between gap-2 py-4 text-sm">
        <span>Gold · {row.term} · {formatCurrency(row.amountInr)}</span>
        <span>{date(row.requestedAt)} IST</span>
        <strong className="capitalize">{row.status}</strong>
      </div>)}
    </section>}
  </>
}
