import { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import { Check } from 'lucide-react'
import { apiClient } from '../../services/apiClient'
import { formatCurrency } from '../../utils/format'
import Button from '../../components/Button'
import SegmentedControl from '../../components/SegmentedControl'
import { selfService } from '../auth/localOtp'

export default function Pricing() {
  const [catalog, setCatalog] = useState(null)
  const [term, setTerm] = useState('monthly')
  const role = useSelector(state => state.auth.session?.role)
  const annual = term === 'annual'
  useEffect(() => {
    let current = true
    apiClient('/subscriptions/pricing', { anonymous: true })
      .then(data => { if (current) setCatalog(data) })
      .catch(() => { if (current) setCatalog(false) })
    return () => { current = false }
  }, [])
  const prices = catalog?.prices
  const start = role ? '/' : selfService ? '/start' : '/login'
  const goldLink = role === 'manager' ? '/subscription?term=' + term :
    start === '/start' ? '/start?term=' + term : start
  const silverLabel = role ? 'Open account' : selfService ? 'Start free' : 'Sign in'
  const goldLabel = role === 'manager' ? 'Manage subscription' :
    start === '/start' ? 'Start free, then request Gold' : silverLabel
  return <section className="mx-auto max-w-4xl py-12 text-center" id="plans">
    <p className="eyebrow">Pilot pricing · Per café</p>
    <h2 className="display-title my-4 text-5xl sm:text-6xl">Start with the first stamp.</h2>
    <p className="mx-auto mb-6 max-w-xl text-sm opacity-80">Every café starts on Silver. Add Gold when you want to measure which guests return and what they spend.</p>
    <SegmentedControl label="Gold term" value={term} onChange={setTerm} options={[
      { value: 'monthly', label: 'Monthly' }, { value: 'annual', label: 'Annual' },
    ]} />
    <div className="mt-7 grid gap-5 text-left sm:grid-cols-2">
      {[false, true].map(gold => <article key={String(gold)}
        className={'flex flex-col rounded-[2rem] p-6 sm:p-8 ' + (gold ? 'tone-moss wallet-surface text-cream-50' : 'card')}>
        <h3 className="font-display text-3xl">{gold ? 'Gold' : 'Silver'}</h3>
        <p className="mt-4"><span className="font-display text-5xl">{gold ? prices ? formatCurrency(prices[term]) : '—' : '₹0'}</span>
          <span className="text-sm opacity-80"> / {annual ? 'year' : 'month'}</span></p>
        <p className="mt-2 text-sm">{!gold ? 'No payment details needed.' : !prices ? catalog === null ? 'Checking pricing…' : 'Price unavailable. Reload to retry.'
          : annual ? 'Save ' + formatCurrency(12 * prices.monthly - prices.annual) + ' compared with 12 months.' : 'One month per approved request.'}</p>
        <ul className="my-6 flex-1 space-y-3 border-t border-current/15 pt-6 text-sm">
          {(gold ? ['Everything in Silver', 'Returning customer revenue', 'Reward usage and item rankings', 'Loyalty ROI calculator'] :
            ['Your logo, colours and QR poster', 'Digital stamp cards and rewards', 'Staff accounts and permissions', 'Customer groups and SMS drafts']).map(item =>
            <li key={item} className="flex gap-3"><Check className="size-4 shrink-0" />{item}</li>)}
        </ul>
        {gold && !catalog?.enabled ? <p className="text-sm">Gold requests are currently closed.</p> :
          <Button variant={gold ? 'accent' : 'primary'} to={gold ? goldLink : start}>
            {gold ? goldLabel : silverLabel}
          </Button>}
      </article>)}
    </div>
    <p className="mx-auto mt-5 max-w-xl text-sm opacity-80">Gold requires a verified manager email and manual approval. These pilot prices are indicative. No online charges or automatic renewals. SMS delivery is unavailable.</p>
  </section>
}
