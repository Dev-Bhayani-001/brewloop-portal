import { useState } from 'react'
import { useDispatch } from 'react-redux'
import { Plus, Trash2 } from 'lucide-react'
import Badge from '../../components/Badge'
import Button from '../../components/Button'
import EmptyState from '../../components/EmptyState'
import { SelectField, TextField } from '../../components/Field'
import Modal from '../../components/Modal'
import SearchInput from '../../components/SearchInput'
import { apiClient } from '../../services/apiClient'
import { formatNumber } from '../../utils/format'
import { toastShown } from '../ui/uiSlice'
import { recipeCost, money, margin } from './costs'
import { portion, servings } from './stock'

function amount(row, stock) {
  return Number((row.quantity * portion(stock[row.id]?.unit).factor).toFixed(3))
}

function RecipePrice({ ingredients, stock, price }) {
  const cost = recipeCost(ingredients, stock)
  return <p className="mt-2 text-xs font-medium">{cost == null ? 'Set missing unit costs in Stock to see margin.' :
    money(cost) + ' cost · ' + money(price) + ' menu price · ' + money(price - cost) + ' gross profit' +
    (price > 0 ? ' · ' + margin(price, cost) + ' margin' : '')}</p>
}

function RecipeEditor({ item, stock, close, refresh }) {
  const dispatch = useDispatch()
  const [rows, setRows] = useState(() => item.ingredients.length
    ? item.ingredients.map(row => ({ id: row.id, value: amount(row, stock) }))
    : [{ id: '', value: '' }])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const options = Object.values(stock).map(i => ({ value: i.id, label: i.name }))
  const update = (index, value) => setRows(rows.map((row, i) => i === index ? value : row))
  const ingredients = rows.map(row => ({ id: row.id, quantity: Number(row.value) / portion(stock[row.id]?.unit).factor }))
  const complete = ingredients.every(row => stock[row.id] && row.quantity > 0)
  const left = complete && servings(ingredients, stock)

  async function save(event) {
    event.preventDefault()
    if (busy || !complete) return
    setBusy(true)
    setError('')
    try {
      await apiClient('/inventory/recipes/' + item.id, {
        method: 'POST', body: { version: item.version, ingredients },
      })
      dispatch(toastShown({ title: ingredients.length ? 'Recipe saved' : 'Recipe removed', description: item.name }))
      close()
      refresh()
    } catch (err) {
      setBusy(false)
      setError(err.status ? err.message : 'Unable to confirm this recipe. Close and refresh to check.')
    }
  }

  return <Modal open size="lg" title={<span className="wrap-anywhere">{item.name}</span>} onClose={close}
    description="Enter quantities for one serving. Each sale deducts these ingredients."
    footer={<>
      <Button variant="secondary" disabled={busy} onClick={close}>Cancel</Button>
      <Button type="submit" form="recipe-form" loading={busy} disabled={!complete || (!rows.length && !item.ingredients.length)}
        variant={rows.length ? 'primary' : 'danger'}>{rows.length ? 'Save recipe' : 'Remove recipe'}</Button>
    </>}>
    <form id="recipe-form" onSubmit={save} className="space-y-4">
      {rows.map((row, index) => {
        const ingredient = stock[row.id]
        const { unit, step, factor } = portion(ingredient?.unit)
        return <div key={index} className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2 rounded-xl bg-cream-50 p-3 dark:bg-white/5 sm:grid-cols-[minmax(0,1fr)_9rem_auto]">
          <SelectField className="col-span-2 min-w-0 sm:col-span-1" required label={'Ingredient ' + (index + 1)}
            value={row.id} onChange={e => update(index, { id: e.target.value, value: '' })}
            options={[{ value: '', label: 'Choose ingredient' }, ...options.map(option => ({
              ...option, disabled: rows.some(r => r !== row && r.id === option.value),
            }))]} />
          <TextField type="number" className="min-w-0" label={unit ? 'Amount (' + unit + ')' : 'Amount'}
            required step={step} min={step} max={999999999.999 * factor} disabled={!ingredient}
            value={row.value} onChange={e => update(index, { ...row, value: e.target.value })} />
          <Button variant="ghost" size="icon" icon={Trash2} aria-label={'Remove ingredient ' + (index + 1)}
            onClick={() => setRows(rows.filter((_, i) => i !== index))} />
          {ingredient && <p className="col-span-full text-xs opacity-75">{formatNumber(ingredient.balance)} {ingredient.unit} on hand</p>}
        </div>
      })}
      {rows.length < Math.min(50, options.length) && <Button icon={Plus} variant="secondary" size="sm"
        onClick={() => setRows([...rows, { id: '', value: '' }])}>Add ingredient</Button>}
      {!rows.length && item.ingredients.length > 0 && <p>Removing this recipe stops deductions on future sales. Existing bills can still be reversed.</p>}
      {complete && left != null && <p role="status" className="text-sm">{left
        ? 'Current stock covers ' + formatNumber(left) + (left === 1 ? ' serving.' : ' servings.')
        : 'Restock before selling this item. There isn’t enough for one serving.'}</p>}
      {complete && rows.length > 0 && <RecipePrice ingredients={ingredients} stock={stock} price={item.price} />}
      {error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
    </form>
  </Modal>
}

export default function Recipes({ items, recipes, refresh }) {
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState(null)
  const stock = Object.fromEntries(items.filter(i => !i.archived).map(i => [i.id, i]))
  const visible = recipes.filter(item => item.name.toLowerCase().includes(query.trim().toLowerCase()))
  const linked = recipes.filter(item => item.ingredients.length)
  if (!recipes.length) return <section className="card p-5"><Button to="/menu">Add your first menu item</Button></section>
  if (!Object.keys(stock).length) return <EmptyState title="Add stock first" description="Add an inventory item to use as your first ingredient." />
  return <>
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <SearchInput className="w-full sm:max-w-xs" placeholder="Search menu" aria-label="Search menu" value={query} onChange={e => setQuery(e.target.value)} />
      <p className="text-sm">{linked.length} of {recipes.length} menu items linked</p>
    </div>
    <section className="card">
      {!visible.length ? <EmptyState title="No matching menu items" /> :
        <ul className="divide-y divide-current/10">
          {visible.map(item => {
            const left = servings(item.ingredients, stock)
            return <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-semibold wrap-anywhere">{item.name}</h2>
                  {!item.active && <Badge>Inactive</Badge>}
                  {left != null && <Badge tone={left ? 'success' : 'danger'}>{left
                    ? formatNumber(left) + (left === 1 ? ' serving' : ' servings') : 'Needs restock'}</Badge>}
                </div>
                <p className="mt-1 text-sm wrap-anywhere opacity-75">{left === null ? 'No automatic deductions' :
                  item.ingredients.map(row => stock[row.id] ? formatNumber(amount(row, stock)) + ' ' +
                    portion(stock[row.id].unit).unit + ' ' + stock[row.id].name : 'Refresh inventory').join(' · ')}</p>
                {left != null && <RecipePrice ingredients={item.ingredients} stock={stock} price={item.price} />}
              </div>
              <Button size="sm" variant={left === null ? 'secondary' : 'primary'} onClick={() => setEditing(item)}>
                {left === null ? 'Add recipe' : 'Edit recipe'}
              </Button>
            </li>
          })}
        </ul>}
    </section>
    {editing && <RecipeEditor item={editing} stock={stock} close={() => setEditing(null)} refresh={refresh} />}
  </>
}
