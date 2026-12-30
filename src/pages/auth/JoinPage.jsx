import ClaimCard from '../../features/loyalty/ClaimCard'
import CafeLogo from '../../components/CafeLogo'
import { cafeTone } from '../../utils/brand'
import { localOtp, otpPath } from '../../features/auth/localOtp'
import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Button from '../../components/Button'
import { TextField } from '../../components/Field'
import { login } from '../../features/auth/authSlice'
import { activeCafeSelected, toastShown } from '../../features/ui/uiSlice'
import { apiClient } from '../../services/apiClient'
import AuthLayout from './AuthLayout'

export default function JoinPage() {
  const { cafeId } = useParams()
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const session = useSelector((state) => state.auth.session)
  const [cafe, setCafe] = useState(null)
  const [receiptCode] = useState(() => window.location.hash.slice(1))
  const walkIn = receiptCode.startsWith('receipt-')
  const receiptToken = walkIn ? receiptCode.slice('receipt-'.length) : undefined
  const account = walkIn && session?.role === 'customer' ? session.user : null
  const [name, setName] = useState(account?.name ?? '')
  const [phone, setPhone] = useState(account?.phone ?? '')
  const [card, setCard] = useState(walkIn ? '' : receiptCode)
  useEffect(() => {
    if (receiptCode) window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search)
  }, [receiptCode])
  const [challenge, setChallenge] = useState(null)
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  useEffect(() => {
    if (!cafeId) return
    let current = true
    apiClient(otpPath + '/cafes/' + encodeURIComponent(cafeId))
      .then((data) => { if (current) setCafe(data) })
      .catch(() => { if (current) setError('This café is unavailable. Ask for a new QR code.') })
    return () => { current = false }
  }, [cafeId])

  if (session?.role === 'customer' && receiptCode && !walkIn) {
    return <AuthLayout>
      <h1 className="display-title mb-5 text-4xl">Keep your stamps</h1>
      <ClaimCard initialCode={receiptCode} onClaimed={() => navigate('/portal/loyalty', { replace: true })} />
      <Button className="mt-4" variant="ghost" to="/portal/loyalty">Back to wallet</Button>
    </AuthLayout>
  }

  if (session && !account) {
    return (
      <AuthLayout>
        <h1 className="display-title text-4xl">Already signed in</h1>
        <p className="my-5">Sign out before verifying a mobile number, or open this link in a private window.</p>
        <Button to={session.role === 'customer' ? '/portal/loyalty' : '/'}>Back to my account</Button>
      </AuthLayout>
    )
  }

  async function submit(event) {
    event.preventDefault()
    if (pending) return
    setPending(true)
    setError('')
    try {
      if (!challenge) {
        if (walkIn && (!cafeId || !/^[a-f0-9]{32}$/.test(receiptToken))) throw new Error('Scan the original receipt again.')
        const claimCode = card.replace(/[\s-]/g, '').toUpperCase()
        if (claimCode && !/^[A-F0-9]{16}$/.test(claimCode)) throw new Error('Enter all 16 characters of the card code.')
        const result = await apiClient(otpPath + '/request', {
          method: 'POST', body: { phone, cafeId, receiptCode: receiptToken, name: name.trim() || undefined, claimCode: claimCode || undefined },
        })
        setChallenge(result)
      } else {
        const result = await dispatch(login({ challenge: challenge.challenge, code })).unwrap()
        dispatch(activeCafeSelected(result.joinedCafeId ?? null))
        if (walkIn && result.stampsClaimed === 0) {
          dispatch(toastShown({ title: 'Receipt linked. This visit already counted.' }))
        } else if (result.stampsClaimed) {
          const n = result.stampsClaimed
          dispatch(toastShown({ title: `${n} ${n === 1 ? 'stamp' : 'stamps'} added to your wallet` }))
        }
        navigate('/portal/loyalty', { replace: true })
      }
    } catch (err) {
      setError(err.message || String(err))
    } finally {
      setPending(false)
    }
  }

  return (
    <AuthLayout>
      {cafe && <div className={cafeTone(cafe) + ' wallet-surface mb-5 flex items-center gap-3 rounded-2xl p-4 text-cream-50'}>
        <CafeLogo cafe={cafe} />
        <p className="text-sm wrap-anywhere">{cafe.tagline || 'Your loyalty card at ' + cafe.name}</p>
      </div>}
      <p className="eyebrow mb-3">{cafe ? cafe.city : 'BrewLoop loyalty'}</p>
      <h1 className="display-title text-[40px] leading-tight">
        {challenge ? 'Verify your mobile' : walkIn ? 'Claim your stamps' : cafeId ? cafe?.name || 'Join this café' : receiptCode ? 'Keep your stamps' : 'Open your wallet'}
      </h1>
      <p className="mt-3 text-sm">
        {challenge ? 'Enter the six digits for +91 ' + phone + '.' : walkIn
          ? `Verify your number to link this bill to your ${cafe?.name ?? 'café'} card. We’ll create a card if you’re new. Only active offers count. Visits are limited to one per paid day (IST).`
          : cafeId
          ? 'Join free to collect stamps. Already a member? Use your usual number.'
          : receiptCode ? 'Your receipt code is filled in. Verify the number you gave the café to see your stamps and bill.'
          : 'Use your original mobile number to recover your existing wallet. For your first card, include the private code from the counter.'}
      </p>
      <form onSubmit={submit} className="mt-6 space-y-4">
        {challenge ? (
          <>
            {localOtp ? <div className="rounded-xl bg-cream-100 p-4 text-sm text-espresso-900">
              Local test OTP · <strong className="font-mono text-lg tracking-widest">{challenge.mockOtp}</strong>
              <p>Valid for five minutes. No SMS was sent.</p>
            </div> : <p>Check your SMS. The code expires in five minutes.</p>}
            <TextField label="Six-digit OTP" required inputMode="numeric" autoComplete="one-time-code"
              pattern="[0-9]{6}" maxLength={6} value={code} onChange={(e) => setCode(e.target.value)} />
          </>
        ) : (
          <>
            {cafeId && <TextField label="Full name" autoComplete="name" required minLength={2} maxLength={100}
              value={name} onChange={(e) => setName(e.target.value)} />}
            <TextField label="Mobile number" prefix="+91" required type="tel" inputMode="numeric" readOnly={Boolean(account?.phone)}
              autoComplete="tel-national" pattern="[6-9][0-9]{9}" maxLength={10} placeholder="10 digits"
              value={phone} onChange={(e) => setPhone(e.target.value)} />
            {walkIn ? <details className="text-sm">
              <summary className="cursor-pointer">Already have an unlinked card from staff?</summary>
              <TextField label="Card code" hint="Use the separate 16-character code issued at the counter."
                value={card} autoComplete="off" onChange={(e) => setCard(e.target.value)} />
            </details> : <TextField label="Card code" required={Boolean(receiptCode)} hint="Only for a new card issued by staff. Valid for 15 minutes."
              value={card} autoComplete="off" onChange={(e) => setCard(e.target.value)} />}
          </>
        )}
        {!localOtp && !challenge && <p className="text-sm">By requesting a code you agree to receive a verification SMS. Message rates may apply.</p>}
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <Button className="w-full cursor-pointer" variant="accent" type="submit" loading={pending}
          disabled={Boolean(cafeId && !cafe)}>{challenge ? walkIn ? 'Verify and claim stamps' : 'Verify and open wallet' : localOtp ? 'Get test OTP' : 'Send SMS code'}</Button>
        {challenge && <Button variant="ghost" className="w-full cursor-pointer" onClick={() => {
          setChallenge(null)
          setCode('')
          setError('')
        }}>Change details or request another code</Button>}
      </form>
      <Link className="mt-5 inline-block text-sm underline" to="/login">Back to sign in</Link>
    </AuthLayout>
  )
}
