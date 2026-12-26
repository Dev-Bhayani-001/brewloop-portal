import { Link } from 'react-router-dom'
import BrandMark from '../../components/BrandMark'
import LegalFooter from '../../components/LegalFooter'
import ThemeToggle from '../../components/ThemeToggle'
import CupStory from '../../features/loyalty/CupStory'

/** Split-screen auth frame: an editorial brand panel on the left, the form on the right. */
export default function AuthLayout({ children }) {
  return (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-[1.05fr_1fr]">
      <section className="auth-panel m-3 hidden rounded-3xl p-10 lg:flex lg:flex-col">
        <div className="relative z-10">
          <Link to="/" aria-label="BrewLoop home"><BrandMark accent="#7a4d2c" /></Link>
        </div>
        <CupStory />
      </section>

      <section className="auth-scope flex min-w-0 flex-col px-4 py-5 sm:px-12">
        <div className="flex items-center justify-between">
          <div className="lg:hidden">
            <Link to="/" aria-label="BrewLoop home"><BrandMark /></Link>
          </div>
          <div className="ml-auto">
            <ThemeToggle className="max-sm:[&_span]:hidden max-sm:[&_button]:size-9" />
          </div>
        </div>
        <div className="mx-auto my-auto w-full min-w-0 max-w-sm animate-fade-up py-6 sm:py-10">{children}</div>
        <LegalFooter />
      </section>
    </div>
  )
}
