import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Coffee, QrCode, Gift, RotateCcw } from 'lucide-react'
import BrandMark from '../components/BrandMark'
import Button from '../components/Button'
import LegalFooter from '../components/LegalFooter'
import StampCard from '../features/onboarding/StampCard'
import { otpEnabled, selfService } from '../features/auth/localOtp'

const steps = [
  [Coffee, 'Choose a drink', 'Pick a menu item, set its price and decide how many purchases earn a free one.'],
  [QrCode, 'Give the first stamp', 'Add a guest at checkout or let them join by QR. They can claim their stamps later.'],
  [Gift, 'Bring them back', 'Customers see their progress on their phone. Staff apply the reward on their next eligible bill.'],
]

export default function Welcome() {
  const [count, setCount] = useState(3)
  return (
    <main className="mx-auto max-w-7xl px-5 sm:px-10 lg:px-16">
      <header className="flex items-center justify-between gap-3 border-b border-current/10 py-5">
        <BrandMark />
        <nav className="flex items-center gap-5 text-sm font-medium">
          {otpEnabled && <Link className="hidden sm:inline" to="/join">My wallet</Link>}
          <Button to="/login" variant="secondary">Sign in</Button>
        </nav>
      </header>
      <section className="grid items-center gap-8 py-10 lg:grid-cols-[1fr_0.95fr] lg:gap-16 lg:py-20">
        <div>
          <p className="eyebrow">Loyalty for independent cafés</p>
          <h1 className="display-title mt-5 text-[clamp(2.7rem,14vw,3.5rem)] sm:text-[clamp(3.5rem,7vw,6.5rem)] leading-[.98] tracking-[-.035em]">First cup today.<br /><em className="text-roast-600 dark:text-roast-200">Regular tomorrow.</em></h1>
          <p className="mt-6 max-w-md text-lg leading-relaxed text-espresso-600 dark:text-cream-300">Start a digital stamp card with the first order. Guests can save it later, so the queue keeps moving.</p>
          <div className="mt-7 flex flex-wrap items-center gap-5">
            {selfService && <Button size="lg" to="/start" iconRight={ArrowRight}>Set up my café</Button>}
            <Link className="text-sm font-medium underline underline-offset-4" to="/demo">Estimate break-even visits</Link>
          </div>
          {otpEnabled && <Link className="mt-6 block text-sm underline sm:hidden" to="/join">Open my customer wallet</Link>}
        </div>
        <div className="relative overflow-hidden rounded-[2rem] bg-[#f1dfc7] px-5 py-8 text-espresso-900 sm:p-12">
          <div className="pointer-events-none absolute -top-40 -right-24 size-96 rounded-full border-[56px] border-[#e8c5a3]" />
          <div className="relative mx-auto max-w-sm">
            <p className="mb-6 text-xs font-semibold tracking-widest uppercase">Try a sample card</p>
            <div className="-rotate-3 transition-transform hover:rotate-0 motion-reduce:transform-none">
              <StampCard cafe="Juniper House" drink="Oat latte" goal={5} count={count} />
            </div>
            <div className="mt-9 flex flex-wrap items-center justify-between gap-3">
              <span aria-live="polite" className="text-sm font-medium">{count === 5 ? 'Free latte unlocked!' : (5 - count) + ' to go'}</span>
              <Button variant="accent" icon={count === 5 ? RotateCcw : Coffee} onClick={() => setCount(count === 5 ? 0 : count + 1)}>
                {count === 5 ? 'Start again' : 'Add a stamp'}
              </Button>
            </div>
          </div>
        </div>
      </section>
      <section className="grid gap-7 border-t border-current/10 py-9 sm:grid-cols-3 sm:gap-12">
        {steps.map(([Icon, title, copy]) => <article key={title}>
          <Icon className="mb-3 size-6 text-roast-500" />
          <h2 className="display-title text-3xl">{title}</h2>
          <p className="mt-2 text-sm leading-relaxed text-espresso-600 dark:text-cream-300">{copy}</p>
        </article>)}
      </section>
      <LegalFooter className="py-7" />
    </main>
  )
}
