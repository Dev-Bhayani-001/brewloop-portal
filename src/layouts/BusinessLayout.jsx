import { useBadgeCount } from '../components/useBadgeCount'
import { authApi } from '../services/apiClient'
import { accessUpdated } from '../features/auth/authSlice'
import { useCallback, useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import {
  BarChart3,
  Boxes,
  Coffee,
  Gem,
  Heart,
  History, ShieldAlert,
  Home,
  Plus,
  ReceiptText,
  Search,
  Settings,
  Sparkles,
  UserPlus,
  Users,
} from 'lucide-react'

import { ReceiptClaims, receiptClaims } from '../features/billing/receiptClaims'
import useWorkspace from '../hooks/useWorkspace'
import AppShell from './AppShell'
import PlanBadge from '../components/PlanBadge'
import {
  selectCardsByCustomer,
  selectCurrentBusiness,
  selectCustomers,
  selectFeatures,
  selectSession,
  selectMayBill,
} from '../app/selectors'
import { matchesCustomer } from '../hooks/useCustomerSearch'
import { can } from '../utils/permissions'
import { fetchMenu } from '../features/menu/menuSlice'
import { fetchCustomers } from '../features/customers/customersSlice'
import { fetchOffers } from '../features/offers/offersSlice'
import { fetchBills } from '../features/billing/billingSlice'

function BusinessHeader({ business }) {
  return (
    <div className="mx-1 rounded-3xl bg-white/6 p-3.5 ring-1 ring-white/10">
      <p className="display-title truncate text-[20px] leading-none text-cream-50">{business?.name}</p>
      <div className="mt-1.5 flex items-center gap-2">
        <PlanBadge plan={business?.plan} />
        <span className="text-xs text-cream-300">{business?.city}</span>
      </div>
    </div>
  )
}

const loaders = [fetchMenu, fetchOffers, fetchBills]

export default function BusinessLayout() {
  const dispatch = useDispatch()
  const workspace = useWorkspace(loaders)
  const [claims] = useState(receiptClaims)
  useEffect(() => () => claims.clear(), [claims])
  const session = useSelector(selectSession)
  const business = useSelector(selectCurrentBusiness)
  const features = useSelector(selectFeatures)
  const customers = useSelector(selectCustomers)
  const cardsByCustomer = useSelector(selectCardsByCustomer)
  const mayBill = useSelector(selectMayBill)
  const role = session?.role
  const lowStock = useBadgeCount(can(role, 'inventory') && '/inventory/low-count', session?.userId, 'brewloop-stock-changed')
  const error = useSelector(state => state.customers.error)

  useEffect(() => {
    dispatch(fetchCustomers())
    // Pick up a new QR enrollment or a sale made in another tab.
    const updateAccess = () => authApi.getMe().then(user => dispatch(accessUpdated(user))).catch(() => {})
    const timer = setInterval(updateAccess, 30000)
    const refresh = () => { updateAccess(); dispatch(fetchCustomers()) }
    window.addEventListener('focus', refresh)
    return () => { clearInterval(timer); window.removeEventListener('focus', refresh) }
  }, [dispatch])

  const counter = [
    { to: '/', label: 'Home', icon: Home, end: true },
    { to: '/bills/new', label: 'New bill', icon: Plus },
    { to: '/customers', label: 'Customers', icon: Users },
    { to: '/bills', label: 'Bills', icon: ReceiptText, end: true },
  ]

  const team = { to: '/team', label: role === 'manager' ? 'Team & access' : 'My access', icon: UserPlus }
  const manage = [
    team,
    can(role, 'inventory') && { to: '/inventory', label: 'Inventory', icon: Boxes, badge: lowStock, badgeLabel: lowStock === 1 ? 'item to restock' : 'items to restock' },
    role === 'manager' && { to: '/closing', label: 'Daily closing', icon: ReceiptText },
    role === 'manager' && { to: '/activity', label: 'Activity history', icon: History },
    role === 'manager' && { to: '/alerts', label: 'Security alerts', icon: ShieldAlert },
    role === 'manager' && { to: '/subscription', label: 'Subscription', icon: Gem },
    role === 'manager' && { to: '/retention', label: 'Retention', icon: Heart },
    can(role, 'menu') && { to: '/menu', label: 'Menu', icon: Coffee },
    can(role, 'offers') && { to: '/offers', label: 'Offers', icon: Sparkles },
    can(role, 'analytics') && { to: '/analytics', label: 'Analytics & ROI', icon: BarChart3, locked: !features.analytics },
    can(role, 'settings') && { to: '/settings', label: 'Business & branding', icon: Settings },
  ].filter(Boolean)

  const navigation = [{ title: 'Counter', items: counter.filter(item => mayBill || item.to !== '/bills/new') }]
  if (manage.length) navigation.push({ title: 'Manage', items: manage })

  const mobileTabs = [
    counter[0],
    counter[2],
    mayBill ? { ...counter[1], primary: true } : team,
    counter[3],
    { action: 'palette', label: 'Search', icon: Search },
  ]

  const commands = [
    mayBill && { to: '/bills/new', label: 'Start a new bill', icon: Plus, keywords: 'bill sale checkout' },
    { to: '/customers?add=1', label: 'Add a customer', icon: UserPlus, keywords: 'new member card' },
    ...counter.filter((item) => item.to !== '/bills/new').map((item) => ({ ...item, label: `Go to ${item.label}` })),
    ...manage.map((item) => ({ ...item, label: `Go to ${item.label}` })),
    can(role, 'offers') && { to: '/offers/new', label: 'Create an offer', icon: Sparkles, keywords: 'reward stamp' },
  ].filter(Boolean)

  const searchPeople = useCallback(
    (query) =>
      customers
        .filter((customer) => matchesCustomer(customer, cardsByCustomer[customer.id], query))
        .slice(0, 5)
        .map((customer) => ({
          id: customer.id,
          label: customer.name,
          sublabel: `${customer.phone} · ${cardsByCustomer[customer.id]?.cardNumber ?? ''}`,
          to: `/customers/${customer.id}`,
        })),
    [customers, cardsByCustomer],
  )

  return (
    <ReceiptClaims.Provider value={claims}>
    {error && <p role="alert" className="bg-roast-100 p-3 text-center text-espresso-900">{error} <button className="underline" onClick={() => dispatch(fetchCustomers())}>Retry</button></p>}
    <AppShell
      workspace={workspace}
      navigation={navigation}
      header={<BusinessHeader business={business} />}
      mobileTabs={mobileTabs}
      commands={commands}
      searchPeople={searchPeople}
    />
    </ReceiptClaims.Provider>
  )
}
