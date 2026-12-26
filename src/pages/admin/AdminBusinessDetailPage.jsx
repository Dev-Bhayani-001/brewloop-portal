import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Pause, Play, UserPlus } from 'lucide-react'

import Avatar from '../../components/Avatar'
import Badge from '../../components/Badge'
import Button from '../../components/Button'
import EmptyState from '../../components/EmptyState'
import ConfirmAction from '../../components/ConfirmAction'
import PlanBadge from '../../components/PlanBadge'
import StatTile from '../../components/StatTile'
import {
  updateBusinessPlanThunk,
  updateBusinessStatusThunk,
} from '../../features/admin/adminSlice'
import MemberActions from '../../features/admin/MemberActions'
import { AddMemberModal, CredentialsModal } from '../../features/admin/MemberModals'
import { toastShown } from '../../features/ui/uiSlice'
import { PLAN_ORDER, PLANS } from '../../utils/planFeatures'
import { MEMBER_STATUS_TONE, ROLE_LABELS } from '../../utils/permissions'
import { formatCurrency, formatDate, formatNumber } from '../../utils/format'

function ChangePlanModal({ business, plan, onClose }) {
  const dispatch = useDispatch()
  const isDowngrade = PLAN_ORDER.indexOf(plan) < PLAN_ORDER.indexOf(business.plan)

  const confirm = async () => {
    await dispatch(updateBusinessPlanThunk({ id: business.id, plan })).unwrap()
    dispatch(toastShown(`${business.name} moved to ${PLANS[plan].label}`))
    onClose()
  }

  return (
    <ConfirmAction
      title={`Move to ${PLANS[plan].label}?`}
      action="Change plan"
      onClose={onClose}
      onConfirm={confirm}
    >
      The new plan takes effect immediately for everyone at {business.name}.
      {isDowngrade && ' Features outside this plan will be hidden. Existing data is kept.'}
    </ConfirmAction>
  )
}

export default function AdminBusinessDetailPage() {
  const { businessId } = useParams()
  const dispatch = useDispatch()
  const [params, setParams] = useSearchParams()
  const business = useSelector((state) => state.admin.businesses.find((entry) => entry.id === businessId))
  const allUsers = useSelector((state) => state.admin.users)
  const [changingStatus, setChangingStatus] = useState(false)
  const [pendingPlan, setPendingPlan] = useState(null)
  const [credentials, setCredentials] = useState(null) // { user, title }
  const addingMember = params.get('addMember') === '1'

  if (!business) return <EmptyState title="Business not found" />

  const members = allUsers.filter((user) => user.businessId === businessId)
  const { customerCount, monthBills, monthSales } = business
  const isActive = business.status === 'active'

  const setAddingMember = (open) => {
    const next = new URLSearchParams(params)
    if (open) next.set('addMember', '1')
    else next.delete('addMember')
    setParams(next, { replace: true })
  }

  const toggleStatus = async () => {
    const nextStatus = isActive ? 'paused' : 'active'
    await dispatch(updateBusinessStatusThunk({ id: business.id, status: nextStatus })).unwrap()
    setChangingStatus(false)
    dispatch(toastShown(isActive ? `${business.name} paused — members can't sign in` : `${business.name} reactivated`))
  }

  return (
    <>
      <Link to="/admin" className="mb-4 inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-sm font-semibold text-espresso-500 hover:bg-white hover:text-espresso-900">
        <ArrowLeft className="size-4" /> Businesses
      </Link>

      <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-3 wrap-anywhere">
            <h1 className="display-title text-[40px] leading-none sm:text-[48px]">{business.name}</h1>
            <Badge tone={isActive ? 'success' : 'warning'}>{business.status}</Badge>
          </div>
          <p className="mt-1 text-sm text-espresso-500">
            {business.city} · card prefix {business.cardPrefix} · since {formatDate(business.createdAt)}
          </p>
        </div>
        <Button variant={isActive ? 'danger' : 'secondary'} icon={isActive ? Pause : Play} onClick={() => setChangingStatus(true)}>
          {isActive ? 'Pause business' : 'Reactivate'}
        </Button>
      </header>

      <section className="mb-6 grid grid-cols-2 gap-3 max-lg:[&>*:last-child]:col-span-2 lg:grid-cols-3 lg:gap-4">
        <StatTile label="Customers" value={customerCount == null ? "—" : formatNumber(customerCount)} />
        <StatTile label="Bills this month" value={monthBills == null ? "—" : formatNumber(monthBills)} />
        <StatTile
          label="Sales this month"
          value={monthSales == null ? "—" : formatCurrency(monthSales)}
        />
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="card min-w-0 lg:col-span-2">
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-cream-200 px-5 py-4">
            <div>
              <h2 className="display-title text-[22px] leading-tight">Members</h2>
              <p className="text-[13px] text-espresso-500">Managers and counter staff who can sign in.</p>
            </div>
            <Button size="sm" icon={UserPlus} onClick={() => setAddingMember(true)}>
              Add member
            </Button>
          </header>
          {members.length ? (
            <ul className="divide-y divide-cream-200">
              {members.map((member) => (
                <li key={member.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                  <Avatar name={member.name} size="sm" />
                  <div className="min-w-0 flex-1 basis-44">
                    <p className="truncate text-sm font-medium">
                      {member.name}
                      <span className="ml-2 text-[13px] font-normal text-espresso-500">{ROLE_LABELS[member.role]}</span>
                    </p>
                    <p className="wrap-anywhere text-[13px] text-espresso-500">
                      {member.phone} · {member.email}
                    </p>
                  </div>
                  <Badge tone={MEMBER_STATUS_TONE[member.status]}>
                    {member.status === 'invited' ? 'awaiting first login' : member.status}
                  </Badge>
                  <MemberActions
                    member={member}
                    onPasswordReset={(user) => setCredentials({ user, title: 'Password reset' })}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              icon={UserPlus}
              title="No members yet"
              description="Add the owner as a manager so they can start issuing cards."
              action={
                <Button icon={UserPlus} onClick={() => setAddingMember(true)}>
                  Add manager
                </Button>
              }
            />
          )}
        </section>

        <section className="card p-5">
          <div className="flex items-center justify-between">
            <h2 className="display-title text-[22px] leading-tight">Plan</h2>
            <PlanBadge plan={business.plan} />
          </div>
          <div className="mt-4 space-y-2">
            {PLAN_ORDER.map((id) => (
              <button
                key={id}
                type="button"
                disabled={id === business.plan}
                onClick={() => setPendingPlan(id)}
                className={`flex w-full items-center justify-between rounded-xl border p-3 text-left transition ${
                  id === business.plan
                    ? 'border-roast-400 bg-roast-50 dark:bg-roast-500/15'
                    : 'border-cream-300 hover:border-espresso-400/40 hover:bg-cream-50 dark:border-white/15 dark:hover:border-white/30'
                }`}
              >
                <span>
                  <span className="block text-sm font-semibold">{PLANS[id].label}</span>
                  <span className="block text-[13px] text-espresso-500 dark:text-cream-300/80">{PLANS[id].tagline}</span>
                </span>
                {id === business.plan && <Badge tone="accent">Current</Badge>}
              </button>
            ))}
          </div>
          <p className="mt-3 text-[13px] text-espresso-500 dark:text-cream-300/80">Changes apply immediately. Downgrades hide data, never delete it.</p>
        </section>
      </div>

      {changingStatus && (
        <ConfirmAction
          title={`${isActive ? 'Pause' : 'Reactivate'} ${business.name}?`}
          action={isActive ? 'Pause business' : 'Reactivate'}
          onClose={() => setChangingStatus(false)}
          onConfirm={toggleStatus}
          danger={isActive}
        >
          {isActive ? 'Managers and staff will lose access until you reactivate this café.' : 'Managers and staff will regain access.'}
        </ConfirmAction>
      )}
      {pendingPlan && <ChangePlanModal business={business} plan={pendingPlan} onClose={() => setPendingPlan(null)} />}
      {addingMember && (
        <AddMemberModal
          businessId={business.id}
          defaultRole={members.length ? 'staff' : 'manager'}
          onClose={() => setAddingMember(false)}
          onCreated={(user) => {
            setAddingMember(false)
            setCredentials({ user, title: 'Login created' })
          }}
        />
      )}
      {credentials && (
        <CredentialsModal user={credentials.user} title={credentials.title} onClose={() => setCredentials(null)} />
      )}
    </>
  )
}
