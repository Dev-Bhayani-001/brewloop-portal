import { useState } from 'react'
import { Link } from 'react-router-dom'
import { formatCurrency, formatPercent } from '../../utils/format'
import { estimateImpact } from './impact'

export default function LoyaltyImpact({ data }) {
  const [share, setShare] = useState('')
  const [margin, setMargin] = useState('')
  const [costs, setCosts] = useState('')
  const { returnSales, returnBuyers, redemptions, rewardDiscounts } = data.impact
  const earned = data.offerPerformance.reduce((n, offer) => n + offer.earned, 0)
  const used = data.offerPerformance.reduce((n, offer) => n + offer.redeemed, 0)
  const shareOfSales = data.revenue ? returnSales / data.revenue : 0
  const estimate = estimateImpact(returnSales, share, margin, costs)
  return <section className="card overflow-hidden">
    <div className="tone-moss wallet-surface grid gap-6 p-6 text-cream-50 sm:p-8 lg:grid-cols-2">
      <div className="min-w-0">
        <h2 className="text-sm font-medium text-cream-200">Loyalty performance · Return sales</h2>
        <p className="my-2 font-display text-5xl wrap-anywhere">{formatCurrency(returnSales)}</p>
        <p className="text-sm">{returnBuyers} returning {returnBuyers === 1 ? 'buyer' : 'buyers'} · {data.revenue ? formatPercent(shareOfSales) + ' of net sales' : 'No paid sales'}</p>
        <div className="my-4 h-2 overflow-hidden rounded-full bg-white/15">
          <div className="h-full bg-[var(--tone-ink)]" style={{ width: shareOfSales * 100 + '%' }} />
        </div>
        <p className="text-xs leading-relaxed text-cream-200">Sales after a customer’s first purchase day at this café, including customers who first visited before this period. Dates follow India time.</p>
      </div>
      <div className="grid content-center gap-4">
        <div className="flex flex-wrap justify-between gap-2 border-b border-white/20 pb-3">
          <span>Reward discounts</span><strong>{formatCurrency(rewardDiscounts)} · {redemptions} {redemptions === 1 ? 'reward' : 'rewards'}</strong>
        </div>
        <div className="flex flex-wrap justify-between gap-2">
          <span>Redemption rate</span><strong>{earned ? formatPercent(used / earned) : '—'}</strong>
        </div>
        <p className="text-xs text-cream-200">{used} of {earned} rewards earned in this period have been used so far. Discounts above include earlier rewards used during this period.</p>
        <Link className="w-fit text-sm font-semibold underline underline-offset-4" to="/retention">Find customers to bring back →</Link>
      </div>
    </div>
    <details className="p-5 sm:p-6">
      <summary className="cursor-pointer font-display text-2xl">Estimate loyalty ROI</summary>
      <p className="mt-3 max-w-3xl text-sm">How much return business do you think loyalty generated? Receipts alone can’t tell us. Try your assumptions for this period. These numbers stay in this view.</p>
      <div className="my-5 grid gap-4 md:grid-cols-3">
        {[
          ['Return sales caused by loyalty (%)', share, setShare, '20'],
          ['Contribution margin (%)', margin, setMargin, '60'],
          ['Extra program costs (₹)', costs, setCosts, '500'],
        ].map(([label, value, change, example], i) =>
          <label className="text-sm" key={label}>{label}
            <input type="number" min={i === 2 ? 0.01 : 0} step="any" max={i === 2 ? undefined : 100}
              className="field-input mt-2" value={value} placeholder={'Example ' + example}
              onChange={event => change(event.target.value)} />
          </label>)}
      </div>
      <p className="rounded-xl bg-tint-sage p-4 font-medium wrap-anywhere" role="status">
        {estimate ? <>Estimated ROI {formatPercent(estimate.roi)} · Net contribution {formatCurrency(estimate.profit)}
          {estimate.breakEven != null && <> · Extra sales to break even {formatCurrency(estimate.breakEven)}</>}</>
          : 'Enter percentages between 0 and 100 and a cost above zero.'}
      </p>
      <p className="mt-3 text-xs leading-relaxed">ROI = (return sales × estimated loyalty share × margin − costs) ÷ costs. Use margin after variable costs. Include fees and any extra fulfilment costs. Sales already reflect discounts, so avoid counting them twice.</p>
    </details>
  </section>
}
