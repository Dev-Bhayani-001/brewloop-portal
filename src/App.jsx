import { useOnline } from './features/pwa/useOnline'
import { localMail } from './features/auth/access'
import { lazy, Suspense, useLayoutEffect, useRef } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigationType } from 'react-router-dom'

import AdminLayout from './layouts/AdminLayout'
import BusinessLayout from './layouts/BusinessLayout'
import { RequireAuth, RequireCapability, RequireRole } from './layouts/RouteGuards'
import { otpEnabled, selfService } from './features/auth/localOtp'

import UserLayout from './layouts/UserLayout'

const AlertsPage = lazy(() => import('./pages/AlertsPage'))
const ActivityPage = lazy(() => import('./pages/ActivityPage'))
const RetentionPage = lazy(() => import('./pages/app/RetentionPage'))
const TeamPage = lazy(() => import('./pages/app/TeamPage'))
const AccountLink = lazy(() => import('./pages/auth/AccountLink'))
const LocalInbox = import.meta.env.DEV ? lazy(() => import('./pages/auth/LocalInbox')) : null
const AdminBusinessDetailPage = lazy(() => import('./pages/admin/AdminBusinessDetailPage'))
const AdminBusinessesPage = lazy(() => import('./pages/admin/AdminBusinessesPage'))
const AdminMembersPage = lazy(() => import('./pages/admin/AdminMembersPage'))
const AdminPlansPage = lazy(() => import('./pages/admin/AdminPlansPage'))
const AnalyticsPage = lazy(() => import('./pages/app/AnalyticsPage'))
const ClosingPage = lazy(() => import('./pages/app/ClosingPage'))
const BillsPage = lazy(() => import('./pages/app/BillsPage'))
const BusinessSettingsPage = lazy(() => import('./pages/app/BusinessSettingsPage'))
const CounterPage = lazy(() => import('./pages/app/CounterPage'))
const CustomerDetailPage = lazy(() => import('./pages/app/CustomerDetailPage'))
const CustomersPage = lazy(() => import('./pages/app/CustomersPage'))
const InventoryPage = lazy(() => import('./pages/app/InventoryPage'))
const MenuPage = lazy(() => import('./pages/app/MenuPage'))
const NewBillPage = lazy(() => import('./pages/app/NewBillPage'))
const OfferEditorPage = lazy(() => import('./pages/app/OfferEditorPage'))
const OffersPage = lazy(() => import('./pages/app/OffersPage'))
const JoinPage = lazy(() => import('./pages/auth/JoinPage'))
const StartCafe = lazy(() => import('./pages/auth/StartCafe'))
const LaunchPage = lazy(() => import('./pages/app/LaunchPage'))
const PricingPage = lazy(() => import('./pages/PricingPage'))
const SubscriptionPage = lazy(() => import('./pages/app/SubscriptionPage'))
const OwnerDemo = lazy(() => import('./pages/OwnerDemo'))
const LoginPage = lazy(() => import('./pages/auth/LoginPage'))
const SetPasswordPage = lazy(() => import('./pages/auth/SetPasswordPage'))
const PrivacyPage = lazy(() => import('./pages/legal/PrivacyPage'))
const TermsPage = lazy(() => import('./pages/legal/TermsPage'))
const UserLoyaltyPage = lazy(() => import('./pages/portal/UserLoyaltyPage'))
const UserBillsPage = lazy(() => import('./pages/portal/UserBillsPage'))

function PageScroll() {
  const { pathname, hash } = useLocation()
  const navigation = useNavigationType()
  const previous = useRef(pathname)
  useLayoutEffect(() => {
    if (pathname !== previous.current && !hash && navigation !== 'POP') {
      window.scrollTo({ top: 0, behavior: 'instant' })
    }
    previous.current = pathname
  }, [pathname, hash, navigation])
  return null
}

export default function App() {
  const online = useOnline()
  return (
    <BrowserRouter>
      <PageScroll />
      {!online && <div role="status" className="bg-espresso-900 px-4 py-2 text-center text-sm text-cream-50 print:hidden lg:pl-72">
        You’re offline. Reconnect to refresh data and save changes.
      </div>}
      <Suspense fallback={<p role="status" className="p-8 text-center">Loading BrewLoop…</p>}>
        <Routes>
          <Route path="/pricing" element={<PricingPage />} />
          <Route path="/demo" element={<OwnerDemo />} />
          {selfService && <Route path="/start" element={<StartCafe />} />}
          {otpEnabled && <Route path="/join/:cafeId?" element={<JoinPage />} />}
          <Route path="/account/:kind" element={<AccountLink />} />
          {localMail && <Route path="/inbox" element={<LocalInbox />} />}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/set-password" element={<SetPasswordPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/terms" element={<TermsPage />} />

          <Route element={<RequireAuth />}>
            {otpEnabled && <Route element={<RequireRole roles={['manager']} />}>
              <Route path="/launch" element={<LaunchPage />} />
            </Route>}
            {/* Platform admin portal */}
            <Route path="/admin" element={<RequireRole roles={['platform_admin']} />}>
              <Route element={<AdminLayout />}>
                <Route index element={<AdminBusinessesPage />} />
                <Route path="businesses/:businessId" element={<AdminBusinessDetailPage />} />
                <Route path="members" element={<AdminMembersPage />} />
                <Route path="activity" element={<ActivityPage />} />
                <Route path="alerts" element={<AlertsPage />} />
                <Route path="plans" element={<AdminPlansPage />} />
              </Route>
            </Route>

            {/* Customer / User portal */}
            <Route path="/portal" element={<RequireRole roles={['customer']} />}>
              <Route element={<UserLayout />}>
                <Route index element={<Navigate to="/portal/loyalty" replace />} />
                <Route path="loyalty" element={<UserLoyaltyPage />} />
                <Route path="bills" element={<UserBillsPage />} />
              </Route>
            </Route>

            {/* Business app — managers & staff */}
            <Route element={<RequireRole roles={['manager', 'staff']} />}>
              <Route element={<BusinessLayout />}>
                <Route index element={<CounterPage />} />
                <Route path="customers" element={<CustomersPage />} />
                <Route path="customers/:customerId" element={<CustomerDetailPage />} />
                <Route path="bills" element={<BillsPage />} />
                <Route path="team" element={<TeamPage />} />
                <Route element={<RequireCapability capability="billing" />}>
                  <Route path="bills/new" element={<NewBillPage />} />
                </Route>

                <Route element={<RequireCapability capability="inventory" />}>
                  <Route path="inventory" element={<InventoryPage />} />
                </Route>
                <Route element={<RequireCapability capability="menu" />}>
                  <Route path="menu" element={<MenuPage />} />
                </Route>
                <Route element={<RequireCapability capability="offers" />}>
                  <Route path="offers" element={<OffersPage />} />
                  <Route path="offers/new" element={<OfferEditorPage />} />
                  <Route path="offers/:offerId" element={<OfferEditorPage />} />
                </Route>
                <Route element={<RequireCapability capability="analytics" />}>
                  <Route path="analytics" element={<AnalyticsPage />} />
                </Route>
                <Route element={<RequireCapability capability="settings" />}>
                  <Route path="activity" element={<ActivityPage />} />
                  <Route path="alerts" element={<AlertsPage />} />
                  <Route path="subscription" element={<SubscriptionPage />} />
                  <Route path="retention" element={<RetentionPage />} />
                  <Route path="closing" element={<ClosingPage />} />
                  <Route path="settings" element={<BusinessSettingsPage />} />
                </Route>
              </Route>
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
