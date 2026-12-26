import { useState } from 'react'
import { ChartNoAxesCombined, PackageOpen, Truck, WheatOff } from 'lucide-react'
import Badge from '../../components/Badge'
import Button from '../../components/Button'
import { formatDate, formatNumber } from '../../utils/format'
import { margin, money, refill, totals, unitPrice } from './costs'

function Panel({ icon: Icon, title, hint, empty, children }) {
  return <section className="card min-w-0 p-4 sm:p-5">
    <div className="flex items-center gap-2">
      <Icon className="size-4 text-roast-500" aria-hidden="true" />
      <h2 className="font-semibold">{title}</h2>
    </div>
    <p className="mt-1 text-xs leading-5 opacity-75">{hint}</p>
    {empty ? <p className="mt-4 rounded-xl bg-black/5 p-4 text-sm dark:bg-white/5">{empty}</p> :
      <ul className="mt-2 divide-y divide-current/10 text-sm">{children}</ul>}
  </section>
}

export default function Insights({ data, items, open, recipes }) {
  const { menu, waste, suppliers, forecast } = data
  const total = totals(data)
  const [all, setAll] = useState(false)
  const coverage = total.sold ? Math.round(100 * total.covered / total.sold) : 0
  const vendors = new Map()
  for (const purchase of suppliers) {
    const key = purchase.supplier?.toLowerCase() ?? ''
    if (!vendors.has(key)) vendors.set(key, { name: purchase.supplier, spend: 0, items: [] })
    const vendor = vendors.get(key)
    vendor.spend += purchase.spend
    vendor.items.push(purchase)
  }
  const missing = items.filter(i => !i.archived && i.unitCost == null)
  const stock = Object.fromEntries(items.map(i => [i.id, i]))
  const row = 'flex flex-wrap items-center justify-between gap-2 py-3 last:pb-0 wrap-anywhere'
  return <div className="space-y-4">
    <div className="grid gap-3 lg:grid-cols-2">
      <section className="rounded-2xl bg-espresso-900 p-5 text-cream-50 dark:bg-roast-950">
        <h2 className="text-sm font-medium">Estimated gross profit · priced sales</h2>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <strong className="display-title tabular text-4xl wrap-anywhere">{money(total.profit)}</strong>
          {total.margin !== '—' && <span className="rounded-full bg-white/10 px-3 py-1 text-sm">{total.margin} margin</span>}
        </div>
        <p className="mt-2 text-sm">{money(total.revenue)} after discounts · {money(total.cost)} ingredient cost</p>
        <p className="mt-1 text-xs text-cream-200">Before waste, labour, rent and other overheads.</p>
      </section>
      <section className="card p-5">
        <div className="flex items-center justify-between gap-2 text-sm">
          <h2 className="font-semibold">Cost coverage</h2><span>{formatNumber(total.covered)} of {formatNumber(total.sold)} servings</span>
        </div>
        <div className="my-3 h-2 overflow-hidden rounded-full bg-cream-200 dark:bg-white/10">
          <div className="h-full rounded-full bg-roast-500" style={{ width: coverage + '%' }} />
        </div>
        <p className="text-sm">{money(total.sales)} total sales · {money(total.sales - total.revenue)} excluded from profit</p>
        <p className="mt-2 text-xs leading-5 opacity-75">Only sales with a fully priced recipe at checkout count towards profit. Voids are excluded.</p>
      </section>
    </div>
    {missing.length > 0 && <div className="card flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
      <span>{missing.length} stock {missing.length === 1 ? 'item needs' : 'items need'} a cost for future sales.</span>
      <Button size="sm" variant="secondary" onClick={() => open(missing[0], 'edit')}>Set cost · <span className="max-w-36 truncate">{missing[0].name}</span></Button>
    </div>}
    <div className="grid items-start gap-4 xl:grid-cols-2">
      <Panel icon={ChartNoAxesCombined} title="Profit by menu item" hint="Ranked by estimated profit from priced servings. Bill discounts are split by selling price."
        empty={!menu.length && 'Save a bill to see performance by menu item.'}>
        {(all ? menu : menu.slice(0, 6)).map(i => <li key={i.id} className={row}>
          <div><strong>{i.name}</strong>
            <p className="mt-1 text-xs opacity-75">{i.covered} of {i.sold} priced · {money(i.sales)} total sales</p>
            {i.cost != null && <p className="mt-1 text-xs opacity-75">{money(i.revenue)} priced sales · {money(i.cost)} cost</p>}
            {i.cost == null && <p className="mt-1 text-xs opacity-75">No cost recorded at checkout</p>}
          </div>
          {i.cost == null ? <Button size="sm" variant="secondary" onClick={recipes}>Check recipe</Button> :
            <div className="text-right"><strong className="tabular">{money(i.revenue - i.cost)}</strong>
              {i.revenue > 0 && <p className="text-xs opacity-75">{margin(i.revenue, i.cost)} margin</p>}</div>}
        </li>)}
        {menu.length > 6 && <li className="pt-2"><Button size="sm" variant="ghost" onClick={() => setAll(!all)}>{all ? 'Show less' : 'View all ' + menu.length}</Button></li>}
      </Panel>
      <Panel icon={PackageOpen} title="Restock forecast" hint="Based on up to 7 complete days of sales, usage and waste. Suggested purchases cover a week or the reorder level, whichever is higher."
        empty={!forecast.length && 'Forecasts appear after 3 full days of tracking with use on at least 2 of those days.'}>
        {forecast.map(i => {
          const buy = refill(i)
          const days = i.balance / i.daily
          return <li key={i.id} className={row}>
            <div><strong>{i.name}</strong> <Badge tone={days < 2 ? 'danger' : days < 7 ? 'warning' : 'success'}>
              {i.balance === 0 ? 'Empty' : days < 1 ? 'Under 1 day' : days === 1 ? '1 day left' : days.toFixed(1) + ' days left'}</Badge>
              <p className="mt-1 text-xs opacity-75">{formatNumber(i.balance)} {i.unit} left · {formatNumber(i.daily)} {i.unit}/day over {i.days} days</p>
              {buy > 0 && <p className="mt-1 text-xs">Suggested refill · {formatNumber(buy)} {i.unit}</p>}
            </div>
            {buy > 0 && stock[i.id] && <Button size="sm" variant="secondary" onClick={() => open(stock[i.id], 'purchase')}>Log purchase</Button>}
          </li>
        })}
      </Panel>
      <Panel icon={WheatOff} title={'Recorded waste · ' + money(total.waste)}
        hint={total.missing ? 'Some losses have no recorded price. Only known costs are included.' : 'Estimated using each ingredient’s unit cost when the waste was logged.'}
        empty={!waste.length && 'No waste recorded in this period.'}>
        {waste.map(i => <li key={i.id} className={row}>
          <div><strong>{i.name}</strong><p className="mt-1 text-xs opacity-75">{formatNumber(i.quantity)} {i.unit} discarded
            {i.unpriced > 0 && ' · ' + formatNumber(i.unpriced) + ' ' + i.unit + ' unpriced'}</p></div>
          <span className="tabular">{money(i.cost)}</span>
          {stock[i.id] && <Button variant="secondary" size="sm" onClick={() => open(stock[i.id], 'history')}>History</Button>}
        </li>)}
      </Panel>
      <Panel icon={Truck} title={'Supplier purchases · ' + money(total.spend)}
        hint="Spend by supplier and ingredient. Price changes compare the last two purchases in this period."
        empty={!suppliers.length && 'Log a purchase with a supplier name to start comparing prices.'}>
        {[...vendors.values()].sort((a, b) => b.spend - a.spend).map(vendor =>
          <li key={vendor.name ?? ''} className="py-3 last:pb-0">
            <div className="flex flex-wrap justify-between gap-2 font-semibold wrap-anywhere">
              <span>{vendor.name || 'Unassigned'}</span><span>{money(vendor.spend)}</span>
            </div>
            {vendor.items.map(i => <div key={i.id} className={row}>
              <div>
                <p>{i.name} · {formatNumber(i.quantity)} {i.unit} · {money(i.spend)}</p>
                <p className="mt-1 text-xs opacity-75">{i.orders} {i.orders === 1 ? 'purchase' : 'purchases'} · Last on {formatDate(i.latest)}</p>
                <p className="mt-1 text-xs">{i.previous > 0 && unitPrice(i.previous, i.unit) + ' → '}{unitPrice(i.rate, i.unit)}</p>
              </div>
              {stock[i.id] && !stock[i.id].archived && <Button variant="secondary" size="sm" onClick={() => open(stock[i.id], 'purchase', i.supplier)}>Log purchase</Button>}
            </div>)}
          </li>)}
      </Panel>
    </div>
    <p className="text-xs leading-5 opacity-75">Periods follow India time and include today. Costs use the latest purchase price or a manager’s later entry. Changing a price affects future bills only.</p>
  </div>
}
