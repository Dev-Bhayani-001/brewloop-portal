import { useCallback, useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { CheckCircle2, Mail, UserPlus } from 'lucide-react'
import { selectSession } from '../../app/selectors'
import Button from '../../components/Button'
import { TextField } from '../../components/Field'
import Modal from '../../components/Modal'
import PageHeader from '../../components/PageHeader'
import { access, localMail } from '../../features/auth/access'

function PermissionFields({ member }) {
  return <fieldset className="space-y-3">
    <legend className="field-label">Staff permissions</legend>
    <p className="text-sm">All staff can issue cards, look up customers and view receipts. Only managers can void sales or manage the team.</p>
    <label className="flex items-center gap-3 text-sm font-medium">
      <input className="size-5 accent-roast-600" name="canBill" type="checkbox" defaultChecked={member?.canBill ?? true} />
      Record bills and redeem rewards
    </label>
    <label className="flex items-center gap-3 text-sm font-medium">
      <input className="size-5 accent-roast-600" name="canEditCustomers" type="checkbox" defaultChecked={member?.canEditCustomers ?? false} />
      Edit existing customer details
    </label>
  </fieldset>
}

export default function TeamPage() {
  const session = useSelector(selectSession)
  const manager = session.role === 'manager'
  const [team, setTeam] = useState(null)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [dialog, setDialog] = useState(null)
  const verified = team?.verified ?? session.user.emailVerified
  const load = useCallback(() => {
    if (!manager) return
    return access.team().then(setTeam).catch(err => setError(err.message))
  }, [manager])
  useEffect(() => {
    load()
    window.addEventListener('focus', load)
    return () => window.removeEventListener('focus', load)
  }, [load])

  function open(action) {
    setError('')
    setNotice('')
    setDialog(action)
  }
  async function run(task, message) {
    if (busy) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await task()
      setDialog(null)
      setNotice(message)
      await load()
    } catch (err) { setError(err.message) }
    finally { setBusy(false) }
  }
  function submit(event) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const permissions = { canBill: data.has('canBill'), canEditCustomers: data.has('canEditCustomers') }
    if (dialog.invite) {
      return run(() => access.invite({ name: data.get('name'), email: data.get('email'), ...permissions }), 'Invitation sent. The link expires in 48 hours.')
    }
    if (dialog.revoke) return run(() => access.revoke(dialog.id), 'Invitation cancelled.')
    if (dialog.status) return run(() => access.update(dialog.id, { active: dialog.active }), dialog.active ? 'Access restored. Sign in again to continue.' : 'Access suspended. Previous sessions have ended.')
    return run(() => access.update(dialog.id, permissions), 'Permissions saved.')
  }

  return <>
    <PageHeader eyebrow="Account" title={manager ? 'Team & access' : 'My access'}
      description={session.user.business?.name}
      actions={manager && <Button disabled={!team?.enabled || !verified || busy} variant="accent" icon={UserPlus} onClick={() => open({ invite: true, title: 'Invite a staff member' })}>Invite staff</Button>} />
    <section className="card flex flex-wrap items-center justify-between gap-4 p-5">
      <div className="min-w-0">
        <h2 className="flex items-center gap-2 text-lg font-semibold">{verified ? <CheckCircle2 className="size-5" /> : <Mail className="size-5" />}{verified ? 'Email verified' : 'Verify your email'}</h2>
        <p className="mt-1 break-all text-sm">{session.user.email}</p>
        {!verified && <p className="mt-2 text-sm">Confirm your work email for password recovery{manager && ' and staff invitations'}.</p>}
      </div>
      {!verified && <Button loading={busy} disabled={team?.enabled === false} onClick={() => run(access.verify, 'Check your inbox. Your verification link lasts one hour.')}>Send verification</Button>}
    </section>
    {team?.enabled === false && <p className="my-3 text-sm">Email delivery needs to be configured before sending links.</p>}
    {localMail && <Link to="/inbox" target="_blank" rel="noreferrer" className="my-4 inline-block text-sm underline">Open local inbox ↗</Link>}
    {notice && <p role="status" className="my-3 rounded-xl bg-tint-sage p-4 text-sm">{notice}</p>}
    {error && !dialog && <p role="alert" className="my-3 text-sm text-red-700 dark:text-red-300">{error} <button className="underline" onClick={() => { setError(''); load() }}>Refresh</button></p>}
    {!manager && <section className="card mt-5 space-y-2 p-5 text-sm">
      <h2 className="display-title text-2xl">Staff permissions</h2>
      <p>Billing and rewards · {session.user.canBill ? 'Allowed' : 'Restricted'}</p>
      <p>Customer edits · {session.user.canEditCustomers ? 'Allowed' : 'Restricted'}</p>
      <p>Ask your café manager to change permissions.</p>
    </section>}
    {team && <>
      {team.invites.length > 0 && <section className="mt-6">
        <h2 className="display-title text-3xl">Pending invitations</h2>
        {team.invites.map(item => <article key={item.id} className="card mt-3 flex flex-wrap items-center justify-between gap-3 p-5">
          <div className="min-w-0 text-sm"><strong className="break-all">{item.details.email}</strong><p>Expires {new Date(item.expiresAt).toLocaleString()}</p></div>
          <div className="flex gap-2">
            <Button size="sm" disabled={busy || !verified} onClick={() => run(() => access.invite(item.details), 'Replacement sent. The previous link has expired.')}>Resend</Button>
            <Button size="sm" variant="secondary" onClick={() => open({ revoke: true, id: item.id, name: item.details.email, title: 'Cancel invitation?' })}>Cancel invite</Button>
          </div>
        </article>)}
      </section>}
      <section className="mt-7 space-y-3">
        <h2 className="display-title text-3xl">Staff · {team.members.length}</h2>
        {!team.members.length && <p className="card p-6 text-sm">No staff yet. Send an invitation so each person can use their own login.</p>}
        {team.members.map(member => <article className="card space-y-3 p-5" key={member.id}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0"><h3 className="break-words font-semibold">{member.name}</h3><p className="text-sm break-all">{member.email}</p></div>
            <span className="rounded-full bg-tint-stone px-3 py-1 text-xs capitalize">{member.status}</span>
          </div>
          <p className="text-sm">{member.canBill ? 'Can bill' : 'No billing'} · {member.canEditCustomers ? 'Can edit customers' : 'No customer edits'} · {member.verified ? 'Verified' : 'Email unverified'}</p>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={() => open({ member, id: member.id, name: member.name, title: 'Edit permissions' })}>Permissions</Button>
            {['active', 'deactivated'].includes(member.status) && <Button variant="ghost" size="sm" onClick={() => open({ status: true, active: member.status !== 'active', name: member.name, id: member.id, title: member.status === 'active' ? 'Suspend access?' : 'Restore access?' })}>{member.status === 'active' ? 'Suspend' : 'Restore'}</Button>}
          </div>
        </article>)}
      </section>
    </>}
    {dialog && <Modal open title={dialog.title} onClose={() => { if (!busy) open(null) }}>
      <form onSubmit={submit} className="space-y-4">
        {dialog.name && <p className="break-all font-medium">{dialog.name}</p>}
        {dialog.invite && <>
          <TextField name="name" label="Full name" required minLength={2} maxLength={80} />
          <TextField name="email" label="Work email" type="email" required maxLength={254} />
        </>}
        {(dialog.invite || dialog.member) && <PermissionFields member={dialog.member} />}
        {dialog.status && <p>{dialog.active ? 'They will need to sign in again.' : 'This blocks sign-in and ends access on all devices.'}</p>}
        {dialog.revoke && <p>The invitation link will stop working.</p>}
        {error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
        <div className="flex justify-end gap-2">
          <Button variant="ghost" disabled={busy} onClick={() => open(null)}>Back</Button>
          <Button type="submit" loading={busy}>{dialog.invite ? 'Send invitation' : dialog.member ? 'Save permissions' : 'Confirm'}</Button>
        </div>
      </form>
    </Modal>}
  </>
}
