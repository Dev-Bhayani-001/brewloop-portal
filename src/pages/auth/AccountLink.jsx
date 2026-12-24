import { useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { useDispatch } from 'react-redux'
import { Check, Mail } from 'lucide-react'
import Button from '../../components/Button'
import { TextField } from '../../components/Field'
import { access, localMail } from '../../features/auth/access'
import { loggedOut } from '../../features/auth/authSlice'
import AuthLayout from './AuthLayout'

const actions = {
  invite: ['Join your team', 'Create your staff login with the invited email. Use your own mobile number.', 'Accept invitation', 'Your staff account is ready. Sign in with your invited email.'],
  verify: ['Confirm your email', 'Only confirm if you requested this link in your BrewLoop account.', 'Verify email', 'Email verified. Return to your café tab to continue.'],
  reset: ['Set a new password', 'Choose a password for your café account. This signs out previous sessions.', 'Reset password', 'Password changed. Sign in with your new password.'],
  recover: ['Recover your account', 'Enter your verified work email. Customers can sign in with a mobile code instead.', 'Send reset link', 'If this email belongs to an eligible account, a link will arrive shortly. It lasts 20 minutes. For an unverified email, contact your administrator.'],
}

export default function AccountLink() {
  const { kind } = useParams()
  const dispatch = useDispatch()
  const [token] = useState(() => window.location.hash.slice(1))
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')
  if (!Object.hasOwn(actions, kind)) return <Navigate to="/login" replace />
  const [heading, intro, submitLabel, success] = actions[kind]
  const needsPassword = kind === 'invite' || kind === 'reset'
  const missing = kind !== 'recover' && !/^[a-f0-9]{64}$/.test(token)
  async function submit(event) {
    event.preventDefault()
    if (busy) return
    const data = Object.fromEntries(new FormData(event.currentTarget))
    if (needsPassword && (data.password.trim().length < 12 || new TextEncoder().encode(data.password).length > 72)) {
      setError('Choose at least 12 characters and no more than 72 bytes.')
      return
    }
    if (needsPassword && data.password !== data.repeat) {
      setError('The passwords do not match.')
      return
    }
    delete data.repeat
    setBusy(true)
    setError('')
    try {
      if (kind === 'recover') await access.recover(data.email)
      else await access.confirm({ ...data, kind, token })
      if (needsPassword) dispatch(loggedOut())
      window.history.replaceState(window.history.state, '', window.location.pathname)
      setDone(true)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }
  return <AuthLayout>
    {done ? <Check className="mb-5 size-8" /> : <Mail className="mb-5 size-8 text-roast-500" />}
    <h1 className="display-title text-4xl">{done ? 'All set' : heading}</h1>
    <p className="my-5 text-sm leading-relaxed">{done ? success : missing ? 'Open the full link from your latest email.' : intro}</p>
    {!done && !missing && <form className="space-y-4" onSubmit={submit}>
      {kind === 'recover' && <TextField label="Work email" type="email" name="email" autoComplete="email" required />}
      {kind === 'invite' && <TextField label="Mobile number" name="phone" prefix="+91" autoComplete="tel-national" inputMode="numeric" pattern="[6-9][0-9]{9}" maxLength={10} required />}
      {needsPassword && <>
        <TextField label="New password" type="password" name="password" minLength={12} maxLength={72} autoComplete="new-password" hint="At least 12 characters" required />
        <TextField label="Confirm password" type="password" name="repeat" autoComplete="new-password" required />
      </>}
      {error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
      <Button loading={busy} variant="accent" type="submit" className="w-full">{submitLabel}</Button>
    </form>}
    <div className="mt-6 flex flex-wrap gap-4 text-sm underline underline-offset-4">
      <Link to="/login">Sign in</Link>
      {kind === 'reset' && !done && <Link to="/account/recover">Request another link</Link>}
      {localMail && kind === 'recover' && <Link to="/inbox">Local inbox</Link>}
    </div>
  </AuthLayout>
}
