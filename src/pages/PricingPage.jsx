import { Link } from 'react-router-dom'
import Pricing from '../features/plans/Pricing'
import BrandMark from '../components/BrandMark'
import LegalFooter from '../components/LegalFooter'

export default function PricingPage() {
  return <main className="mx-auto max-w-6xl px-5 py-6 sm:px-10">
    <header className="flex items-center justify-between border-b border-current/10 pb-5">
      <Link to="/"><BrandMark /></Link>
      <Link to="/demo" className="text-sm underline">Try the demo →</Link>
    </header>
    <h1 className="sr-only">BrewLoop plans and pricing</h1>
    <Pricing />
    <LegalFooter />
  </main>
}
