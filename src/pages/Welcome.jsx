import Pricing from '../features/plans/Pricing'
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
        <nav className="flex items-center gap-3 sm:gap-5 text-sm font-medium">
          <Link to="/demo" className="hidden sm:inline">Demo</Link>
          <Link to="/pricing">Pricing</Link>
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
            <Link className="text-sm font-medium underline underline-offset-4" to="/demo">Try the interactive demo →</Link>
          </div>
          {otpEnabled && <Link className="mt-6 block text-sm underline sm:hidden" to="/join">Open my customer wallet</Link>}
        </div>
        <div className="relative overflow-hidden rounded-[2rem] bg-[#f1dfc7] px-5 py-8 text-[#301e14] sm:p-12">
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
      <section className="tone-moss wallet-surface grid gap-6 rounded-[2rem] p-7 text-cream-50 sm:grid-cols-2 sm:p-12">
        <div>
          <p className="text-sm text-cream-200">Inside the Gold dashboard</p>
          <h2 className="mt-3 font-display text-5xl">Did they come back?</h2>
          <p className="mt-4 max-w-md text-sm leading-relaxed">Separate first-day sales from return visits. See what guests spent after discounts and estimate how many extra orders cover your rewards.</p>
          <Link className="mt-5 inline-block underline underline-offset-4" to="/demo">Try your café’s numbers →</Link>
        </div>
        <div className="rounded-3xl bg-white/10 p-6">
          <p className="text-xs uppercase tracking-widest">Example · 30 days</p>
          <p className="mt-3 font-display text-5xl">₹18,000</p>
          <p className="text-sm">Return sales · 60% of net sales</p>
          <div className="my-5 h-3 overflow-hidden rounded-full bg-white/20"><div className="h-full w-3/5 bg-[#efb889]" /></div>
          <p className="text-sm">₹12,000 from first-day purchases</p>
        </div>
      </section>
      <Pricing />
      <section className="mx-auto max-w-3xl py-8">
        <h2 className="display-title mb-5 text-4xl">Before you open</h2>
        {[
          ['Does a guest need an account at checkout?', 'No. Staff can issue a card with the first sale. The guest can claim it later with a private code and mobile verification.'],
          ['Can a guest use one wallet at different cafés?', 'Yes. Each café has its own card, rewards and staff access. Guests can switch cards in their wallet.'],
          ['What happens when Gold ends?', 'Your café returns to Silver. Cards, customers and rewards stay available. Your analytics history is preserved.'],
          ['Does joining sign customers up for SMS?', 'No. Each café has a separate optional preference in the wallet. Automatic promotional delivery is off.'],
        ].map(([question, answer]) => <details key={question} className="border-t border-current/15 py-5">
          <summary className="cursor-pointer font-medium">{question}</summary>
          <p className="mt-3 text-sm leading-relaxed opacity-80">{answer}</p>
        </details>)}
      </section>
      <LegalFooter className="py-7" />
    </main>
  )
}
