import CafeLogo from '../../components/CafeLogo'
import { cafeTone } from '../../utils/brand'
import { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import { ArrowRight, Check, Copy, Printer, UserPlus } from 'lucide-react'
import { selectCurrentBusiness } from '../../app/selectors'
import { billingApi, customersApi, menuApi, offersApi } from '../../services/apiClient'
import { localOtp } from '../../features/auth/localOtp'
import { posterReward } from '../../features/onboarding/poster'
import { isOfferLive } from '../../features/offers/offersEngine'
import Button from '../../components/Button'
import BrandMark from '../../components/BrandMark'

export default function LaunchPage() {
  const cafe = useSelector(selectCurrentBusiness)
  const link = window.location.origin + '/join/' + cafe.id
  const [feedback, setFeedback] = useState('')
  const [progress, setProgress] = useState(null)
  const [reward, setReward] = useState(null)
  useEffect(() => {
    let revision = 0
    function check() {
      const current = ++revision
      Promise.all([
        menuApi.getItems(), offersApi.getOffers(), customersApi.getCustomers({ limit: 1 }),
        billingApi.getBills({ filter: 'all', limit: 1 }),
      ])
        .then(([items, offers, members, bills]) => {
          if (current !== revision) return
          setReward(posterReward(items, offers))
          setProgress({
            menu: items.some(item => item.active),
            cards: members.total > 0,
            sales: bills.activeCount > 0,
            offers: offers.some(offer => isOfferLive(offer)),
          })
        })
        .catch(() => {
          if (current !== revision) return
          setProgress(false)
          setReward(null)
        })
    }
    check()
    window.addEventListener('focus', check)
    return () => { revision++; window.removeEventListener('focus', check) }
  }, [])
  async function copy() {
    try {
      await navigator.clipboard.writeText(link)
      setFeedback('Join link copied')
    } catch {
      setFeedback('Select and copy the link below.')
    }
  }

  return (
    <main className="cafe-poster mx-auto max-w-6xl px-5 py-6 sm:px-10 print:p-0">
      <header className="flex items-center justify-between print:hidden">
        <BrandMark />
        <Button variant="secondary" iconRight={ArrowRight} to="/">Open counter</Button>
      </header>
      <div className="mt-8 grid items-center gap-8 lg:mt-16 lg:grid-cols-2 lg:gap-16 print:mt-0 print:block">
        <section className="min-w-0 print:hidden">
          <p className="eyebrow">{cafe.city} · {cafe.cardPrefix} loyalty cards</p>
          <h1 className="display-title my-4 text-5xl leading-none wrap-anywhere sm:text-6xl">{cafe.name} is ready.</h1>
          <p>Choose Walk-in sale to bill without a phone number. Guests who want loyalty can join by QR or at the counter. {progress?.offers
            ? 'Stamps start with the first eligible purchase.'
            : 'You can record sales without an offer. Activate one in Offers whenever you’re ready.'}</p>
          <ol className="my-6 divide-y divide-current/10 border-y border-current/10">
            {[
              [progress?.menu, progress?.menu ? 'Menu item ready' : 'Add your first menu item', '/menu'],
              [progress?.sales, 'Record a sale', '/bills/new'],
              [progress?.cards, 'Issue a loyalty card (optional)', '/customers?add=1'],
            ].map(([complete, label, to], i) => <li key={label}>
              <Link to={to} className="flex items-center gap-3 py-4 font-medium">
                <span className={'grid size-7 place-items-center rounded-full text-sm ' + (complete ? 'bg-[#203f35] text-white' : 'border border-current/30')}>
                  {complete ? <Check aria-label="Complete" className="size-4" /> : i + 1}
                </span>{label}<ArrowRight className="ml-auto size-4" />
              </Link>
            </li>)}
          </ol>
          {progress === false && <p role="alert">Could not refresh setup progress.</p>}
          <div className="flex flex-wrap gap-3">
            <Button icon={UserPlus} variant="accent" to="/customers?add=1">Add customer</Button>
            <Button variant="secondary" to="/offers">{progress?.offers ? 'View offers' : 'Set up offers (optional)'}</Button>
            <Button variant="secondary" to="/team">Verify email &amp; invite staff</Button>
          </div>
        </section>
        <section className="min-w-0 text-center">
          <div className={cafeTone(cafe, 'tone-moss') + " rounded-[2rem] bg-[var(--tone-from)] px-5 py-9 text-cream-50 print:rounded-none print:border print:bg-white print:py-16 print:text-black"}>
            <CafeLogo cafe={cafe} className="mx-auto mb-3 size-16" />
            <p className="text-sm tracking-[.16em] uppercase wrap-anywhere">{cafe.name}</p>
            {cafe.tagline && <p className="mt-1 text-sm wrap-anywhere text-[var(--tone-ink)] print:text-black">{cafe.tagline}</p>}
            <h2 className="mt-4 font-display text-5xl">{reward ? <>Buy {reward.goal}, <em>get one free.</em></> : <>Join our <em>regulars club.</em></>}</h2>
            {reward && <p className="mt-3 text-lg wrap-anywhere">{reward.drink} · One stamp per drink</p>}
            <a href={link} target="_blank" rel="noopener noreferrer" className="mx-auto my-6 block w-fit rounded-2xl bg-white p-2">
              <QRCodeSVG value={link} size={208} marginSize={4} level="M" title={'Join ' + cafe.name} />
            </a>
            <p className="text-sm">Scan to open your loyalty card</p>
            <p className="mt-4 font-display text-2xl">brewloop</p>
            {localOtp && <p className="mt-2 text-xs">Local preview only · Open on this computer</p>}
          </div>
          <div className="mt-4 flex flex-wrap justify-center gap-2 print:hidden">
            <Button variant="secondary" to="/settings">Edit branding</Button>
            <Button icon={Printer} variant="secondary" onClick={() => window.print()}>Print poster</Button>
            <Button icon={Copy} variant="secondary" onClick={copy}>Copy link</Button>
          </div>
          <p className="mt-2 text-sm print:hidden" role="status">{feedback}</p>
          <a href={link} target="_blank" rel="noopener noreferrer" className="text-xs break-all underline print:hidden">{link}</a>
        </section>
      </div>
    </main>
  )
}
