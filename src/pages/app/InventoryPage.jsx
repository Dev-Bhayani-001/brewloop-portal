import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Archive, Boxes, CircleAlert, History, Pencil, Plus, RefreshCw, TriangleAlert } from 'lucide-react'
import Badge from '../../components/Badge'
import Button from '../../components/Button'
import EmptyState from '../../components/EmptyState'
import PageHeader from '../../components/PageHeader'
import SearchInput from '../../components/SearchInput'
import SegmentedControl from '../../components/SegmentedControl'
import Insights from '../../features/inventory/Insights'
import { unitPrice } from '../../features/inventory/costs'
import Recipes from '../../features/inventory/Recipes'
import StockDialog from '../../features/inventory/StockDialog'
import StockHistory from '../../features/inventory/StockHistory'
import { stockState } from '../../features/inventory/stock'
import { apiClient } from '../../services/apiClient'
import { formatDateTime, formatNumber } from '../../utils/format'

const groups = {
  active: { label: 'Active items', icon: Boxes, tone: 'neutral' },
  low: { label: 'Low stock', icon: TriangleAlert, tone: 'warning' },
  critical: { label: 'Urgent refill', icon: CircleAlert, tone: 'danger' },
  out: { label: 'Out of stock', icon: CircleAlert, tone: 'danger' },
  archived: { label: 'Archived', icon: Archive, tone: 'neutral' },
  healthy: { label: 'In stock', tone: 'success' },
}

function StockRow({ item, open }) {
  const status = groups[stockState(item)]
  return <li className="grid items-center gap-2 p-4 sm:gap-4 sm:p-5 xl:grid-cols-[minmax(0,1fr)_12rem_auto]">
    <div className="min-w-0">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="font-semibold wrap-anywhere">{item.name}</h2>
        <Badge tone={status.tone}>{status.label}</Badge>
      </div>
      <p className="mt-1 text-xs opacity-70">{item.unitCost == null ? 'Cost missing' : unitPrice(item.unitCost, item.unit)} · Updated {formatDateTime(item.updatedAt)}</p>
    </div>
    <div className="flex flex-wrap items-baseline gap-x-4 xl:block">
      <p><strong className="tabular text-xl">{formatNumber(item.balance)} {item.unit}</strong> <span className="text-xs opacity-75">on hand</span></p>
      <p className="text-xs opacity-75">Reorder at {formatNumber(item.minimum)} {item.unit}</p>
      {item.critical > 0 && <p className="text-xs opacity-75">Urgent at {formatNumber(item.critical)} {item.unit}</p>}
    </div>
    <div className="flex flex-wrap gap-2">
      <Button size="sm" variant="secondary" icon={History} onClick={() => open('history')}>History</Button>
      {!item.archived && <Button size="icon" variant="ghost" icon={Pencil} aria-label={'Edit ' + item.name} onClick={() => open('edit')} />}
      {item.archived ? <Button size="sm" onClick={() => open('restore')}>Restore</Button> :
        <Button size="sm" onClick={() => open('purchase')}>Update stock</Button>}
    </div>
  </li>
}

export default function InventoryPage() {
  const [params, setParams] = useSearchParams()
  const view = params.get('view')
  const tab = ['recipes', 'insights'].includes(view) ? view : 'stock'
  const [days, setDays] = useState('30')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('active')
  const [dialog, setDialog] = useState(null)
  const [revision, setRevision] = useState(0)
  const [result, setResult] = useState(null)
  const page = result?.revision === revision && result.tab === tab ? result : null
  const items = page?.items ?? []

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    const url = tab === 'recipes' ? '/inventory/recipes' : '/inventory/insights?days=' + days
    Promise.all([apiClient('/inventory', { signal }), tab === 'stock' ? null : apiClient(url, { signal })])
      .then(([items, details]) => { if (!signal.aborted) setResult({ revision, tab, items, details }) })
      .catch(() => { if (!signal.aborted) setResult({ revision, tab, error: true }) })
    return () => controller.abort()
  }, [revision, tab, days])

  function refresh() {
    setRevision(value => value + 1)
    window.dispatchEvent(new Event('brewloop-stock-changed'))
  }

  function switchTab(value) {
    setParams(value === 'stock' ? {} : { view: value })
    refresh()
  }

  function saved(kind) {
    setDialog(null)
    setQuery('')
    setFilter(kind === 'archive' ? 'archived' : 'active')
    refresh()
  }

  const counts = { active: 0, low: 0, critical: 0, out: 0, archived: 0 }
  for (const item of items) {
    if (!item.archived) counts.active++
    const state = stockState(item)
    if (state !== 'healthy') counts[state]++
  }
  const restock = counts.low + counts.critical + counts.out
  const visible = items.filter(item =>
    (filter === 'active' ? !item.archived : stockState(item) === filter) &&
    item.name.toLowerCase().includes(query.trim().toLowerCase()))

  return <>
    <PageHeader eyebrow="Manage" title="Inventory"
      description={tab === 'insights' ? 'Review profit, plan refills and track supplier costs.' : tab === 'stock' ? 'Set refill alerts and track stock changes from bills and manual counts.' :
        'Link menu items to ingredients. Serving estimates use current stock for each recipe separately.'}
      actions={<>
        <Button variant="secondary" size="icon" icon={RefreshCw} aria-label="Refresh inventory" onClick={refresh} />
        <Button icon={Plus} onClick={() => setDialog({ mode: 'opening' })}>Add item</Button>
      </>} />
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
      <SegmentedControl label="Inventory view" value={tab} options={[{ value: 'stock', label: 'Stock' },
        { value: 'recipes', label: 'Recipes' }, { value: 'insights', label: 'Insights' }]} onChange={switchTab} />
      {tab === 'insights' && <SegmentedControl size="sm" label="Report period" value={days}
        options={[{ value: '7', label: '7 days' }, { value: '30', label: '30 days' }]}
        onChange={value => { setDays(value); refresh() }} />}
    </div>
    {!page ? <p role="status">Loading stock…</p> : page.error ?
      <p role="alert" className="card p-5">Inventory unavailable. Try refreshing.</p> :
      tab === 'insights' ? <Insights data={page.details} items={items} open={(item, mode, supplier) => setDialog({ item, mode, supplier })} recipes={() => switchTab('recipes')} /> :
      tab === 'recipes' ? <Recipes items={items} recipes={page.details} refresh={refresh} /> :
      !items.length ? <section className="card"><EmptyState icon={Boxes} title="Start with your first stock count"
        description="Add beans, milk or cups and set a reorder level. We’ll flag items that need restocking." /></section> :
      <>
        <div role="group" aria-label="Stock filters" className="mb-4 grid grid-cols-2 gap-2 sm:mb-5 sm:grid-cols-3 xl:grid-cols-5 sm:gap-3">
          {Object.entries(counts).map(([key, count]) => {
            const { label, icon: Icon } = groups[key]
            return <button key={key} type="button" aria-pressed={filter === key}
              onClick={() => { setFilter(key); setQuery('') }}
              className="card flex cursor-pointer items-center justify-between gap-1 p-3 text-left sm:block sm:p-4 transition hover:shadow-soft aria-pressed:ring-2 aria-pressed:ring-roast-500">
              <span className="flex items-center justify-between gap-1 text-sm">{label}
                <Icon aria-hidden="true" className={'hidden size-4 sm:block ' + (count && ['low', 'critical', 'out'].includes(key) ? 'text-roast-500' : 'opacity-60')} />
              </span>
              <span className="display-title tabular block text-2xl sm:mt-2 sm:text-4xl">{count}</span>
            </button>
          })}
        </div>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <SearchInput className="w-full sm:max-w-xs" placeholder="Search inventory" aria-label="Search inventory"
            value={query} onChange={e => setQuery(e.target.value)} />
          <p className="text-sm" role="status">{restock === 0 ? 'No restocks due' :
            restock + (restock === 1 ? ' item needs' : ' items need') + ' restocking'}</p>
        </div>
        <section className="card">
          {visible.length ? <ul className="divide-y divide-current/10">
            {visible.map(item => <StockRow key={item.id} item={item} open={mode => setDialog({ item, mode })} />)}
          </ul> : <EmptyState title="No matching items" description="Try a different search or stock filter." />}
        </section>
      </>}
    {dialog && (dialog.mode === 'history' ? <StockHistory item={dialog.item} close={() => setDialog(null)} /> :
      <StockDialog {...dialog} close={() => setDialog(null)} saved={saved} />)}
  </>
}
