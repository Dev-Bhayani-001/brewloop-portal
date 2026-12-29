import { useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import BrandMark from '../../components/BrandMark'
import Button from '../../components/Button'
import { TextField } from '../../components/Field'
import { starterMenu } from '../../features/onboarding/starterMenu'
import StampCard from '../../features/onboarding/StampCard'
import { acceptSession, cafeOpened } from '../../features/auth/authSlice'
import { otpPath, localOtp } from '../../features/auth/localOtp'
import { apiClient } from '../../services/apiClient'
import { selectSession } from '../../app/selectors'
import { homeFor } from '../../utils/permissions'

const titles = ['Tell us about your café', 'Create your manager login', 'Verify your mobile']
const defaults = { cafe: '', city: '', drink: '', price: '', goal: 5, owner: '', phone: '', email: '', password: '', accepted: false }

export default function StartCafe() {
  const dispatch = useDispatch()
  const session = useSelector(selectSession)
  const [params] = useSearchParams()
  const term = ['annual','monthly'].includes(params.get('term')) ? params.get('term') : null
  const [details, setDetails] = useState(() => ({
    ...defaults,
    cafe: (params.get('cafe') || '').slice(0, 60),
    drink: (params.get('drink') || '').slice(0, 60),
    price: /^[1-9]\d{0,4}$/.test(params.get('price')) ? params.get('price') : '',
    goal: params.get('goal') === '3' ? 3 : 5,
  }))
  const [addDrink, setAddDrink] = useState(Boolean(details.drink || details.price))
  const [addOffer, setAddOffer] = useState(false)
  const offerEnabled = addDrink && addOffer
  const [step, setStep] = useState(0)
  const [challenge, setChallenge] = useState(null)
  const [code, setCode] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const heading = useRef(null)
  useEffect(() => { heading.current?.focus() }, [step])
  if (session) return <Navigate replace to={step === 2 && session.role === 'manager' ? term ? '/subscription?term=' + term : '/launch' : homeFor(session.role)} />

  function field(name) {
    return {
      name, value: details[name], required: true, maxLength: 80, minLength: 2,
      onChange: e => setDetails({ ...details, [name]: e.target.value }),
    }
  }
  function move(next) {
    setError('')
    setCode('')
    setStep(next)
  }
  async function submit(event) {
    event.preventDefault()
    if (pending) return
    setError('')
    const required = [['cafe', 'city'], ['owner'], []][step]
    if (step === 0 && addDrink) required.push('drink')
    if (required.some(name => details[name].trim().length < 2)) {
      setError('Use at least two characters for each name and city.')
      return
    }
    if (step === 0) return move(1)
    const { phone, cafe, city, owner, email, password, accepted } = details
    if (details.password.trim().length < 12 || new TextEncoder().encode(details.password).length > 72) {
      setError('Use at least 12 characters and no more than 72 bytes for your password.')
      return
    }
    setPending(true)
    try {
      if (step === 1) {
        const result = await apiClient(otpPath + '/owner/request', { method: 'POST', body: { phone } })
        setChallenge(result)
        move(2)
      } else {
        const result = await apiClient(otpPath + '/owner/verify', {
          method: 'POST', body: {
            cafe, city, owner, email, password, accepted,
            ...starterMenu(details, addDrink, addOffer),
            challenge: challenge.challenge, code,
          },
        })
        dispatch(cafeOpened(acceptSession(result)))
      }
    } catch (err) {
      if (err.status === 409) move(1)
      setError(err.status ? err.message : 'Connection lost. If you already verified, try signing in before starting over.')
    } finally {
      setPending(false)
    }
  }

  return (
    <main className="mx-auto max-w-6xl px-5 py-6 sm:px-10">
      <header className="flex items-center justify-between">
        <Link to="/"><BrandMark /></Link>
        <Link className="text-sm underline underline-offset-4" to="/login">Sign in</Link>
      </header>
      <div className="mt-8 grid grid-cols-1 gap-8 lg:mt-16 lg:grid-cols-2 lg:items-center lg:gap-20">
        <form className="mx-auto w-full min-w-0 max-w-md" onSubmit={submit}>
          <div className="mb-6 flex gap-2" aria-hidden="true">
            {titles.map((title, index) => <span key={title} className={'h-1 flex-1 rounded-full ' + (index <= step ? 'bg-roast-500' : 'bg-cream-300')} />)}
          </div>
          <p className="eyebrow">Step {step + 1} of {titles.length} · Silver plan</p>
          <h1 ref={heading} tabIndex={-1} className="display-title mt-3 mb-6 text-4xl leading-none outline-none sm:text-5xl">{titles[step]}</h1>
          {term && <p className="mb-4 text-sm">You’ll start on free Silver. Review the {term} Gold pilot after setup.</p>}
          <fieldset key={step} disabled={pending} className="min-w-0 space-y-4">
            {step === 0 && <>
              <p className="text-sm">Start with your café name and city. You can add menu items and offers at any time.</p>
              <TextField label="Café name" {...field('cafe')} autoComplete="organization" placeholder="Juniper House" />
              <TextField label="City" {...field('city')} autoComplete="address-level2" placeholder="Ahmedabad" />
              <div className="space-y-4 rounded-2xl border border-current/15 p-4">
                <label className="flex cursor-pointer items-center gap-3 font-medium">
                  <input type="checkbox" className="size-4 accent-roast-600" checked={addDrink}
                    onChange={e => { setAddDrink(e.target.checked); setAddOffer(false) }} />
                  Add a first drink now (optional)
                </label>
                {addDrink && <>
                  <TextField label="Signature drink" {...field('drink')} placeholder="Oat latte" />
                  <TextField label="Price in rupees" {...field('price')} type="number" min="1" max="99999" prefix="₹" placeholder="175" />
                  <label className="flex cursor-pointer items-center gap-3 font-medium">
                    <input type="checkbox" className="size-4 accent-roast-600" checked={addOffer}
                      onChange={e => setAddOffer(e.target.checked)} />
                    Activate a stamp offer (optional)
                  </label>
                  {offerEnabled && <div>
                    <label htmlFor="goal" className="field-label">Stamps for a free drink · {details.goal}</label>
                    <input id="goal" className="h-8 w-full accent-roast-600" type="range" min="2" max="10" value={details.goal}
                      onChange={e => setDetails({ ...details, goal: Number(e.target.value) })} />
                    <div className="flex justify-between text-xs"><span>2 stamps</span><span>10 stamps</span></div>
                    <p className="mt-3 text-sm">Each purchase earns one stamp. Guests can redeem the free drink on a later order.</p>
                  </div>}
                </>}
              </div>
            </>}
            {step === 1 && <>
              <TextField label="Your name" {...field('owner')} autoComplete="name" />
              <TextField label="Work email" {...field('email')} maxLength={254} type="email" autoComplete="email" />
              <TextField label="Mobile number" {...field('phone')} prefix="+91" autoComplete="tel-national" type="tel" inputMode="numeric" pattern="[6-9][0-9]{9}" maxLength={10} placeholder="10 digits" />
              <TextField label="Password" {...field('password')} autoComplete="new-password" minLength={12} maxLength={72} type="password" hint="At least 12 characters" />
              <div className="flex items-start gap-2 text-sm">
                <input className="mt-1 size-4 shrink-0 accent-roast-600" type="checkbox" id="consent" required checked={details.accepted} onChange={e => setDetails({ ...details, accepted: e.target.checked })} />
                <label htmlFor="consent">I agree to the <Link target="_blank" className="underline" to="/terms">terms</Link> and <Link target="_blank" className="underline" to="/privacy">privacy policy</Link>{!localOtp && ' and consent to receiving a verification SMS'}.</label>
              </div>
            </>}
            {step === 2 && <>
              <p className="text-sm">Verify +91 {details.phone} to open <strong>{details.cafe}</strong> in {details.city}. {addDrink && <>Your first menu item will be {details.drink} at ₹{details.price}. </>}{offerEnabled ? <>Guests earn a free drink after {details.goal} stamps.</> : 'No offer will be activated.'}</p>
              {localOtp && <p className="rounded-xl bg-tint-sand p-4 text-sm text-espresso-900 dark:text-cream-50">Local test code · <strong className="font-mono text-lg">{challenge.mockOtp}</strong> · No SMS sent</p>}
              <TextField required label="Six-digit code" autoComplete="one-time-code" pattern="[0-9]{6}" inputMode="numeric" maxLength={6} value={code} onChange={e => setCode(e.target.value)} hint="Valid for five minutes. Go back to request another code." />
            </>}
          </fieldset>
          {error && <p role="alert" className="mt-4 text-sm text-red-700 dark:text-red-300">{error}</p>}
          <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
            {step > 0 ? <Button icon={ArrowLeft} variant="ghost" disabled={pending} onClick={() => move(step - 1)}>Back</Button> : <Link to="/" className="text-sm">Cancel</Link>}
            <Button type="submit" size="lg" iconRight={ArrowRight} loading={pending}>{step === 2 ? 'Open my café' : step === 1 ? localOtp ? 'Get test code' : 'Send code' : 'Continue'}</Button>
          </div>
        </form>
        <aside className="mx-auto w-full min-w-0 max-w-md self-start rounded-[2rem] bg-[#f1dfc7] p-3 text-espresso-900 sm:p-9">
          <h2 className="mb-5 text-xs font-semibold tracking-widest uppercase">{offerEnabled ? 'Offer preview' : 'Café preview'}</h2>
          {offerEnabled ? <StampCard cafe={details.cafe} drink={details.drink} goal={details.goal} count={0} /> : (
            <div className="rounded-3xl bg-[#203f35] p-6 text-[#fff7df] sm:p-8">
              <p className="text-sm">{details.city.trim() || 'Your city'}</p>
              <p className="mt-2 wrap-anywhere font-display text-5xl">{details.cafe.trim() || 'Your café'}</p>
              <div className="mt-7 flex justify-between gap-3 border-t border-white/25 pt-4">
                {addDrink ? <><span className="wrap-anywhere">{details.drink.trim() || 'Signature drink'}</span>
                  <span>{details.price && '₹' + details.price}</span></> : 'Set up your menu later'}
              </div>
            </div>
          )}
          <p className="mt-6 text-sm leading-relaxed">{offerEnabled
            ? 'This offer will go live when you open your café. You can change it in Offers.'
            : 'You can take orders as soon as you have a menu item. Stamps start only when you activate an offer.'}</p>
        </aside>
      </div>
    </main>
  )
}
