import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Check, Copy, KeyRound } from 'lucide-react'

import useSave from '../../hooks/useSave'
import Button from '../../components/Button'
import { SelectField, TextField } from '../../components/Field'
import Modal from '../../components/Modal'
import { isValidEmail, phoneDigits, phoneError } from '../customers/customerValidation'
import { inviteMemberThunk } from './adminSlice'

/** Shows the one-time password so the admin can share it with the member. */
export function CredentialsModal({ user, title, onClose }) {
  const [copyError, setCopyError] = useState(null)
  const [copied, setCopied] = useState(false)
  if (!user) return null

  const message = `Hi ${user.name.split(' ')[0]}, your Brewloop login is ready.\nLogin: ${user.email || user.phone}\nOne-time password: ${user.temporaryPassword}\nYou'll set your own password when you first sign in.`

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message)
      setCopyError(null)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
      setCopyError('Copy unavailable. Select and copy the details above manually.')
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      error={copyError}
      title={title}
      description="Share these details with the member. The password works once."
      footer={
        <>
          <Button variant="secondary" icon={copied ? Check : Copy} onClick={copy}>
            {copied ? 'Copied' : 'Copy message'}
          </Button>
          <Button onClick={onClose}>Done</Button>
        </>
      }
    >
      <div className="rounded-xl bg-cream-50 p-4 ring-1 ring-cream-200">
        <dl className="space-y-3 text-sm wrap-anywhere">
          <div>
            <dt className="text-xs text-espresso-500">Member</dt>
            <dd className="font-medium">{user.name}</dd>
          </div>
          <div>
            <dt className="text-xs text-espresso-500">Login</dt>
            <dd className="font-medium">{user.email || user.phone}</dd>
          </div>
          <div>
            <dt className="text-xs text-espresso-500">One-time password</dt>
            <dd className="mt-1 inline-flex max-w-full items-center gap-2 rounded-lg bg-espresso-900 px-3 py-1.5 font-mono text-lg tracking-wider text-cream-50">
              <KeyRound className="size-4 text-roast-400" />
              {user.temporaryPassword}
            </dd>
          </div>
        </dl>
      </div>
      <p className="mt-4 text-[13px] text-espresso-500">
        Copy these details before closing. You’ll need to reset the password to generate another one.
      </p>
    </Modal>
  )
}

const EMPTY_MEMBER = { name: '', phone: '', email: '', role: 'staff' }

export function AddMemberModal({ businessId, businessOptions, defaultRole = 'staff', onClose, onCreated }) {
  const dispatch = useDispatch()
  const users = useSelector((state) => state.admin.users)
  const [form, setForm] = useState({ ...EMPTY_MEMBER, role: defaultRole, businessId: businessId ?? businessOptions?.[0]?.value })
  const [error, setError] = useState(null)
  const set = (field) => (event) => setForm({ ...form, [field]: event.target.value })

  const save = useSave()
  const submit = async (event) => {
    event.preventDefault()
    const email = form.email.trim().toLowerCase()
    const digits = phoneDigits(form.phone)
    const nextErrors = {}
    if (form.name.trim().length < 2) nextErrors.name = 'Enter their full name.'
    const phoneProblem = phoneError(form.phone)
    if (phoneProblem) nextErrors.phone = phoneProblem
    else if (users.some((user) => phoneDigits(user.phone) === digits)) nextErrors.phone = 'This number is already in use.'
    if (!isValidEmail(email)) nextErrors.email = 'Enter a valid email.'
    else if (users.some((user) => user.email.toLowerCase() === email)) nextErrors.email = 'This email is already in use.'
    if (!form.businessId) nextErrors.businessId = 'Choose a business.'
    if (Object.keys(nextErrors).length) return setError(nextErrors)
    return save.run(async () => {
      const res = await dispatch(
        inviteMemberThunk({
          businessId: form.businessId,
          role: form.role,
          name: form.name.trim(),
          phone: form.phone.replace(/\D/g, '').slice(-10),
          email,
        }),
      ).unwrap()
      onCreated(res)
    })
  }

  return (
    <Modal
      open
      onClose={onClose}
      busy={save.saving}
      error={save.error}
      title="Add member"
      description="You’ll get a temporary password to share privately with this member."
      footer={
        <>
          <Button variant="ghost" disabled={save.saving} onClick={onClose}>
            Cancel
          </Button>
          <Button loading={save.saving} type="submit" form="member-form">
            Create login
          </Button>
        </>
      }
    >
      <form id="member-form" onSubmit={submit} className="grid gap-4 sm:grid-cols-2" noValidate>
        {businessOptions && (
          <SelectField
            className="sm:col-span-2"
            label="Business"
            value={form.businessId}
            onChange={set('businessId')}
            options={businessOptions}
          />
        )}
        <TextField
          className="sm:col-span-2"
          label="Full name"
          value={form.name}
          onChange={(event) => {
            setError(null)
            set('name')(event)
          }}
          error={error?.name}
          maxLength={60}
          autoFocus
        />
        <TextField
          label="Mobile"
          prefix="+91"
          type="tel"
          inputMode="numeric"
          maxLength={14}
          value={form.phone}
          onChange={(event) => {
            setError(null)
            set('phone')(event)
          }}
          error={error?.phone}
        />
        <TextField
          label="Email"
          type="email"
          value={form.email}
          onChange={(event) => {
            setError(null)
            set('email')(event)
          }}
          error={error?.email}
        />
        <fieldset className="sm:col-span-2">
          <legend className="field-label">Role</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {[
              ['manager', 'Manager', 'Everything incl. menu, offers & analytics'],
              ['staff', 'Staff', 'Counter only: customers, bills, rewards'],
            ].map(([value, label, hint]) => (
              <label
                key={value}
                className={`flex cursor-pointer gap-3 rounded-xl border p-3 transition ${
                  form.role === value ? 'border-roast-400 bg-roast-50' : 'border-cream-300 hover:bg-cream-50'
                }`}
              >
                <input
                  type="radio"
                  name="role"
                  value={value}
                  checked={form.role === value}
                  onChange={set('role')}
                  className="mt-1 accent-roast-500"
                />
                <span>
                  <span className="block text-sm font-medium">{label}</span>
                  <span className="block text-[13px] text-espresso-500">{hint}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      </form>
    </Modal>
  )
}
