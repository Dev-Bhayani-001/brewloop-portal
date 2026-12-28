import { localMail } from '../../features/auth/access'
import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { ArrowRight, Eye, EyeOff, KeyRound } from 'lucide-react'

import { otpEnabled, selfService } from '../../features/auth/localOtp'
import InstallApp from '../../features/pwa/InstallApp'
import AuthLayout from './AuthLayout'
import Button from '../../components/Button'
import { TextField } from '../../components/Field'
import { selectSession } from '../../app/selectors'
import { errorCleared, login } from '../../features/auth/authSlice'
import { signInDestination } from '../../utils/permissions'
import { DEMO_ACCOUNTS } from '../../services/mockDb'

export default function LoginPage() {
  const { state } = useLocation()
  const dispatch = useDispatch()
  const session = useSelector(selectSession)
  const { status, error } = useSelector((state) => state.auth)
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  if (session) return <Navigate to={signInDestination(session, state?.from)} replace />

  const handleSubmit = (event) => {
    event.preventDefault()
    dispatch(login({ identifier, password }))
  }

  const fillDemo = (account) => {
    dispatch(errorCleared())
    setIdentifier(account.identifier)
    setPassword(account.password)
  }

  return (
    <AuthLayout>
      <h1 className="display-title text-4xl leading-none sm:text-[44px]">Welcome back</h1>
      <p className="mt-3 text-espresso-500 dark:text-cream-300/80">Sign in with your email or phone number.</p>
      {otpEnabled && (
        <div className="mt-5 space-y-4">
          <Button to="/join" variant="secondary" className="w-full">Open my wallet with OTP</Button>
          <div className="flex items-center gap-3 text-xs text-espresso-500 dark:text-cream-300/80">
            <span className="h-px flex-1 bg-current opacity-25" />Or use a password<span className="h-px flex-1 bg-current opacity-25" />
          </div>
        </div>
      )}
      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <TextField
          label="Phone or email"
          placeholder="98250 11111 or you@cafe.in"
          autoComplete="username"
          value={identifier}
          onChange={(event) => setIdentifier(event.target.value)}
          required
        />
        <div className="relative">
          <TextField
            label="Password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
          <button
            type="button"
            onClick={() => setShowPassword((value) => !value)}
            className="absolute right-2 bottom-1.5 rounded-full p-2 text-espresso-400 hover:bg-cream-100 hover:text-espresso-700 dark:text-cream-300/70 dark:hover:text-cream-50"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>

        {error && (
          <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800 ring-1 ring-red-200 dark:bg-red-500/15 dark:text-red-300 dark:ring-red-500/30">
            {error}
          </p>
        )}

        <Button type="submit" size="lg" className="w-full" loading={status === 'loading'} iconRight={ArrowRight}>
          Sign in
        </Button>

        <p className="text-center text-xs text-espresso-500 dark:text-cream-300/80">
          By signing in you agree to our{' '}
          <Link to="/terms" className="underline underline-offset-2 hover:text-espresso-900 dark:hover:text-cream-50">
            Terms
          </Link>{' '}
          and{' '}
          <Link to="/privacy" className="underline underline-offset-2 hover:text-espresso-900 dark:hover:text-cream-50">
            Privacy Policy
          </Link>
          .
        </p>
      </form>
      {selfService && <Link to="/start" className="mt-4 inline-block font-medium underline underline-offset-4">New here? Set up your café</Link>}

      <p className="mt-5 text-sm text-espresso-500 dark:text-cream-300/80">
        <Link to="/account/recover" className="font-medium underline underline-offset-4">Forgot your password?</Link>
        {localMail && <Link to="/inbox" className="ml-4 underline">Local inbox</Link>}
      </p>

      <InstallApp className="mt-3 text-roast-600 hover:underline dark:text-roast-200" />

      {import.meta.env.DEV && (
        <div className="mt-8 border-t border-cream-200 pt-5 dark:border-white/10">
          <p className="eyebrow flex items-center gap-1.5">
            <KeyRound className="size-3" /> Try a demo account
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {DEMO_ACCOUNTS.map((account) => (
              <button
                key={account.identifier}
                type="button"
                title={account.identifier}
                onClick={() => fillDemo(account)}
                className="rounded-full px-3 py-1.5 text-[13px] font-medium text-espresso-700 ring-1 ring-espresso-900/10 transition-colors hover:text-espresso-900 hover:ring-espresso-900/30 dark:text-cream-200 dark:ring-white/15 dark:hover:text-cream-50 dark:hover:ring-white/35"
              >
                {account.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </AuthLayout>
  )
}
