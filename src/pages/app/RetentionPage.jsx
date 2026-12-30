import { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { selectCurrentBusiness } from '../../app/selectors'
import { apiClient } from '../../services/apiClient'
import Button from '../../components/Button'
import PageHeader from '../../components/PageHeader'
import SearchInput from '../../components/SearchInput'
import { audiences, reminder } from '../../features/loyalty/retention'

function Draft({ initial, id, onWithdrawn }) {
  const [text, setText] = useState(initial)
  const [status, setStatus] = useState('')
  async function copy() {
    let allowed
    try {
      allowed = (await apiClient('/customers/' + id + '/marketing')).enabled
    } catch {
      setStatus('Unable to verify SMS permission. Try again.')
      return
    }
    if (!allowed) return onWithdrawn()
    try {
      await navigator.clipboard.writeText(text)
      setStatus('Copied. No message sent.')
    } catch {
      setStatus('Select the text above and copy it manually.')
    }
  }
  return <div className="mt-4">
    <textarea aria-label="Edit reminder" className="w-full rounded-xl border border-current/20 p-3 text-sm"
      rows={4} value={text} onChange={e => { setText(e.target.value); setStatus('') }} />
    <p className="my-2 text-xs">For SMS only. Confirm the offer and permission before sending.</p>
    <Button disabled={!text.trim()} onClick={copy}>Copy reminder</Button>
    <span className="ml-2 text-sm" role="status">{status}</span>
  </div>
}

export default function RetentionPage() {
  const cafe = useSelector(selectCurrentBusiness)
  const [rows, setRows] = useState(null)
  const [retry, setRetry] = useState(0)
  const [days, setDays] = useState(30)
  const [selected, setSelected] = useState(null)
  const [search, setSearch] = useState('')
  const [notice, setNotice] = useState('')
  const [onlyAllowed, setOnlyAllowed] = useState(false)
  const [limit, setLimit] = useState(20)
  const [open, setOpen] = useState(null)
  useEffect(() => {
    let current = true
    apiClient('/customers/retention').then(data => { if (current) setRows(data) })
      .catch(() => { if (current) setRows(false) })
    return () => { current = false }
  }, [cafe.id, retry])
  if (rows === null) return <p role="status">Checking visits and rewards…</p>
  if (!rows) return <p role="alert">Could not load visits. <Button onClick={() => setRetry(retry + 1)}>Retry</Button></p>
  const groups = audiences(days).map(group => ({ ...group, members: rows.filter(group.match) }))
  const segment = selected ?? Math.max(0, groups.findIndex(group => group.members.length))
  const matches = groups[segment].members.filter(row => (!onlyAllowed || row.marketingSms) && row.name.toLowerCase().includes(search.trim().toLowerCase()))
  function select(index) {
    setNotice('')
    setSelected(index)
    setSearch('')
    setOpen(null)
    setLimit(20)
  }
  return <>
    <PageHeader eyebrow="Customers" title="Bring people back"
      description="A visit is a day with at least one paid bill at this café (IST). Groups can overlap. Regulars have visited on five or more days."
      actions={<label className="text-sm">Away for
        <select className="ml-2 rounded-xl border border-current/25 p-2" value={days}
          onChange={e => { setDays(Number(e.target.value)); select(3) }}>
          {[14,30,60].map(n => <option key={n} value={n}>{n} days</option>)}
        </select>
      </label>} />
    <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
      {groups.map(({ label, members }, i) =>
        <button key={i} aria-pressed={segment === i} onClick={() => select(i)}
          className="card p-4 text-left transition hover:shadow-soft aria-pressed:ring-2 aria-pressed:ring-roast-500">
          <span className="display-title block text-4xl">{members.length}</span>
          <span className="text-sm">{label}</span>
        </button>)}
    </div>
    <section className="card divide-y divide-current/10">
      <div className="flex flex-wrap items-center justify-between gap-3 p-5">
        <h2 className="display-title text-2xl">{groups[segment].label}</h2>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={onlyAllowed} onChange={e => setOnlyAllowed(e.target.checked)} />
          SMS opt-ins only ({groups[segment].members.filter(row => row.marketingSms).length})
        </label>
        <SearchInput className="w-full sm:w-60" aria-label="Search group" placeholder="Find a customer" value={search}
          onChange={e => { setSearch(e.target.value); setLimit(20) }} />
      </div>
      {notice && <p role="status" className="p-5 text-sm">{notice}</p>}
      {!matches.length && <p className="p-6 text-sm">{search ? 'No matching customers.' : onlyAllowed ? 'No SMS opt-ins in this group.' : 'No customers in this group yet.'}</p>}
      {matches.slice(0,limit).map(row => <article key={row.id} className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 wrap-anywhere">
            <Link className="font-semibold hover:underline" to={'/customers/' + row.id}>{row.name} →</Link>
            <p className="mt-1 text-sm opacity-75">{row.visits} {row.visits === 1 ? 'visit day' : 'visit days'} · {row.daysAway === null ? 'No purchases' : row.daysAway === 0 ? 'Today' : row.daysAway + 'd ago'}</p>
            {row.offer && <p className="text-sm">One stamp left · {row.offer}</p>}
            {row.rewards > 0 && <p className="text-sm">Rewards available · {row.rewards}</p>}
          </div>
          {row.marketingSms ? <Button variant="secondary" aria-expanded={open === row.id} onClick={() => { setNotice(''); setOpen(open === row.id ? null : row.id) }}>
            {open === row.id ? 'Close draft' : 'Draft SMS'}
          </Button> : <span className="rounded-full bg-tint-stone px-3 py-2 text-xs">SMS off</span>}
        </div>
        {row.marketingSms && open === row.id && <Draft id={row.id} onWithdrawn={() => {
          setNotice('SMS permission changed. The draft was closed without copying.')
          setOpen(null)
          setRows(current => current.map(member => member.id === row.id ? { ...member, marketingSms: false } : member))
        }} initial={reminder(row, cafe.name, segment)} />}
      </article>)}
      {matches.length > limit && <Button className="m-4" variant="secondary" onClick={() => setLimit(limit + 20)}>Show more</Button>}
    </section>
  </>
}
