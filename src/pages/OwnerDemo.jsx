import CafeDemo from '../features/onboarding/CafeDemo'
import { selfService } from '../features/auth/localOtp'
import { useState } from 'react'
import BrandMark from '../components/BrandMark'
import { Link } from 'react-router-dom'
import { formatCurrency } from '../utils/format'
import { pilot } from '../utils/pilot'

const initial = { ticket: 200, margin: 60, visits: 20, rewards: 600, fee: 999 }
const fields = [
  ['ticket', 'Average bill', 50, 1000, 10],
  ['margin', 'Margin after variable costs', 5, 100, 1],
  ['visits', 'Extra paid visits per month', 0, 150, 1],
  ['rewards', 'Monthly cost of all rewards', 0, 10000, 50],
  ['fee', 'Monthly fee assumption', 0, 5000, 1],
]

export default function OwnerDemo() {
  const [values, setValues] = useState(initial)
  const { breakEven, net, gross } = pilot(values)
  return (
    <main className="min-h-screen bg-cream-100 text-espresso-900 dark:bg-[#121110] dark:text-cream-50">
      <div className="mx-auto max-w-5xl px-5 py-6 md:px-10">
        <header className="flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 text-xl font-semibold"><BrandMark /></Link>
          <Link className="rounded-full border border-cream-300 px-5 py-2 text-sm" to={selfService ? "/start" : "/login"}>{selfService ? "Set up my café →" : "Sign in →"}</Link>
        </header>
        <CafeDemo />
        <Link to="/pricing" className="underline">Compare plans →</Link>
        <h2 className="mt-10 max-w-2xl font-display text-5xl leading-none md:text-7xl">What’s a second visit worth to your café?</h2>
        <p className="mt-4 max-w-xl text-espresso-600 dark:text-cream-300">Give Dhruv a stamp with his first coffee. He can claim his card later by phone or join by QR at the table. What if that brings him back?</p>
        <div className="mt-8 grid items-start gap-5 md:grid-cols-2">
          <section className="rounded-3xl bg-espresso-900 p-6 text-cream-50 md:order-last md:p-9" aria-live="polite">
            <h2 className="text-sm text-cream-300">Monthly break-even</h2>
            <p className="mt-2 font-display text-5xl">{breakEven} extra {breakEven === 1 ? 'visit' : 'visits'}</p>
            <p className="mt-4 text-sm text-cream-200">At your current assumptions, {values.visits} additional paid visits would generate {formatCurrency(gross)} in sales.</p>
            <div className="mt-6 border-t border-cream-300/30 pt-5">
              <p className="text-sm text-cream-300">After variable costs, rewards and fee</p>
              <p className="mt-1 font-display text-5xl text-roast-200">{formatCurrency(net)}</p>
              <p className="mt-3 text-sm">{net < 0 ? 'Below break-even. Try a lower reward cost.' : net === 0 ? 'Costs covered exactly.' : 'Estimated monthly surplus.'}</p>
            </div>
          </section>
          <section className="space-y-4 rounded-3xl bg-white p-6 shadow-card dark:bg-white/5">
            <div className="flex justify-between">
              <h2 className="font-semibold">Try your numbers</h2>
              <button className="text-sm text-roast-700 underline dark:text-roast-200" onClick={() => setValues(initial)}>Reset</button>
            </div>
            {fields.map(([key, label, min, max, step]) => (
              <div key={key}>
                <div className="flex justify-between gap-2 text-sm">
                  <label htmlFor={key}>{label}</label>
                  <span className="font-semibold">{key === 'margin' ? values[key] + '%' : key === 'visits' ? values[key] : formatCurrency(values[key])}</span>
                </div>
                <input id={key} type="range" className="h-7 w-full cursor-pointer accent-roast-600" min={min} max={max} step={step}
                  value={values[key]} onChange={(event) => setValues({ ...values, [key]: event.target.valueAsNumber })} />
              </div>
            ))}
          </section>
        </div>
        <p className="my-6 max-w-2xl text-sm text-espresso-600 dark:text-cream-300">Illustrative figures only. No price or sales increase is promised. Count only visits you would otherwise have missed. Include the cost of rewards even for regulars who would have returned anyway. Amounts round to the nearest rupee.</p>
      </div>
    </main>
  )
}
