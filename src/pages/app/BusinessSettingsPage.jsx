import { Link } from 'react-router-dom'
import BrandEditor from '../../features/loyalty/BrandEditor'
import { useSelector } from 'react-redux'
import { Check, MessageSquare, Minus } from 'lucide-react'

import PageHeader from '../../components/PageHeader'
import PlanBadge from '../../components/PlanBadge'
import { selectCurrentBusiness, selectPlan } from '../../app/selectors'
import { FEATURE_ROWS, PLAN_ORDER, PLANS } from '../../utils/planFeatures'
export default function BusinessSettingsPage() {
  const business = useSelector(selectCurrentBusiness)
  const plan = useSelector(selectPlan)

  return (
    <>
      <PageHeader eyebrow="Manage" title={business.name} description={`${business.city} · Card prefix ${business.cardPrefix}`} />

      <BrandEditor key={business.id} business={business} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="min-w-0 space-y-6 lg:col-span-2">
          <section className="card overflow-hidden">
            <header className="flex items-center justify-between border-b border-cream-200 px-5 py-4 sm:px-6">
              <div>
                <h2 className="display-title text-[22px] leading-tight">Your plan</h2>
                <p className="text-[13px] text-espresso-500"><Link className="underline dark:text-cream-200" to="/subscription">Manage subscription →</Link></p>
              </div>
              <PlanBadge plan={plan.id} />
            </header>
            <div className="overflow-x-auto">
              <table className="w-full text-sm max-sm:text-xs max-sm:[&_td]:px-1.5 max-sm:[&_th]:px-1.5">
                <thead>
                  <tr className="text-left">
                    <th className="px-5 py-3 font-medium text-espresso-500 sm:px-6">Feature</th>
                    {PLAN_ORDER.map((id) => (
                      <th
                        key={id}
                        className={`px-4 py-3 text-center font-semibold ${id === plan.id ? 'bg-roast-50 text-roast-700' : ''}`}
                      >
                        {PLANS[id].label}
                        {id === plan.id && <span className="block text-[11px] font-normal">Current</span>}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-cream-200">
                  {FEATURE_ROWS.map((row) => (
                    <tr key={row.key}>
                      <td className="px-5 py-3 sm:px-6">{row.label}</td>
                      {PLAN_ORDER.map((id) => {
                        const included = PLANS[id].features[row.key]
                        const text = row.render?.(PLANS[id])
                        return (
                          <td key={id} className={`px-4 py-3 text-center ${id === plan.id ? 'bg-roast-50/60' : ''}`}>
                            {included ? (
                              text ?? <Check className="mx-auto size-4 text-leaf-600" aria-label="Included" />
                            ) : (
                              <Minus className="mx-auto size-4 text-espresso-400" aria-label="Not included" />
                            )}
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <Link className="card block p-5 font-medium" to="/team">Invite staff and manage permissions →</Link>
        </div>

        <aside className="space-y-6">
          <section className="card p-5 text-sm">
            <h2 className="mb-2 flex items-center gap-2 font-semibold"><MessageSquare className="size-4" /> SMS preferences</h2>
            Customers can opt in through their wallet. Review permissions and draft reminders in Retention. Automatic marketing delivery is off.
            <Link className="mt-3 block underline" to="/retention">Review SMS opt-ins</Link>
          </section>
        </aside>
      </div>
    </>
  )
}
