import { useState } from 'react'
import { Coffee, Gift, RotateCcw } from 'lucide-react'
import StampCard from './StampCard'
import Button from '../../components/Button'
import { formatCurrency } from '../../utils/format'
import { demoTotals } from './demoTotals'
import { selfService } from '../auth/localOtp'

const menu = { 'Oat latte': 180, 'Cold brew': 210, 'Masala chai': 90 }

export default function CafeDemo() {
  const [cafe, setCafe] = useState('Juniper House')
  const [drink, setDrink] = useState('Oat latte')
  const [step, setStep] = useState(0)
  const price = menu[drink]
  const stamps = step === 5 ? 0 : Math.min(3, step)
  const { paid, net, returning, discount } = demoTotals(step, price)
  const actions = ['Sell the first drink', 'Claim Dhruv’s card', 'Record a return visit', 'Earn the reward', 'Redeem free drink']
  const descriptions = [
    'Dhruv orders his first drink. Add a stamp at checkout before he has an account.',
    'His stamp is saved. Simulate opening the wallet with the private card code and mobile verification.',
    'Dhruv’s first stamp is already in his wallet. He returns for another drink.',
    'One stamp left. Record his third purchase to unlock a reward.',
    'Reward ready. On his next visit, apply it to the same drink.',
    'Dhruv paid ₹0 on his fourth visit. His card is ready for the next round.',
  ]
  const setup = new URLSearchParams({ cafe: cafe.trim(), drink, price, goal: 3 })
  return <section className="my-9 grid items-center gap-7 lg:grid-cols-2 lg:gap-14">
    <div className="min-w-0">
      <p className="eyebrow">Interactive demo · Sample orders only</p>
      <h1 className="mt-4 font-display text-5xl leading-none sm:text-6xl">Run a café for a minute.</h1>
      <fieldset disabled={step > 0} className="my-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="text-sm">Café name<input className="field-input mt-1" maxLength={60} value={cafe} onChange={e => setCafe(e.target.value)} /></label>
        <label className="text-sm">Signature drink<select className="field-input mt-1" value={drink} onChange={e => setDrink(e.target.value)}>
          {Object.entries(menu).map(([name, cost]) => <option key={name} value={name}>{name} · ₹{cost}</option>)}
        </select></label>
      </fieldset>
      <p className="min-h-16 text-sm leading-relaxed" aria-live="polite">{descriptions[step]}</p>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {step < 5 ? <Button icon={step >= 3 ? Gift : Coffee} variant="accent" onClick={() => setStep(step + 1)}>{actions[step]}</Button> :
          <Button to={selfService ? '/start?' + setup : '/pricing'}>{selfService ? 'Use this café setup' : 'Explore pricing'}</Button>}
        <Button variant="ghost" icon={RotateCcw} onClick={() => setStep(0)}>Restart</Button>
      </div>
    </div>
    <div className="min-w-0 rounded-[2rem] bg-[#eedbc2] p-4 text-[#302316] sm:p-8">
      <div className="mb-5 flex justify-between text-xs font-medium"><span>Dhruv’s wallet</span><span>{step < 2 ? 'Guest' : 'Member'}</span></div>
      <StampCard cafe={cafe} drink={drink} goal={3} count={stamps} />
      <dl className="mt-5 grid grid-cols-2 gap-4 rounded-2xl bg-[#fff9ef] p-5 text-sm">
        {[['Paid orders', paid],
          ['Net sales', formatCurrency(net)],
          ['Return sales', formatCurrency(returning)],
          ['Reward discount', formatCurrency(discount)]].map(([label, amount]) =>
          <div key={label}><dt>{label}</dt><dd className="font-display text-3xl">{amount}</dd></div>)}
      </dl>
    </div>
  </section>
}
