export const units = [
  { value: 'kg', label: 'Kilograms (kg)' },
  { value: 'g', label: 'Grams (g)' },
  { value: 'L', label: 'Litres (L)' },
  { value: 'ml', label: 'Millilitres (ml)' },
  { value: 'pcs', label: 'Pieces (pcs)' },
]

export const actions = {
  sale: 'Bill deduction', reversal: 'Bill reversal',
  purchase: 'Purchase', usage: 'Usage', waste: 'Waste', count: 'Physical count',
  edit: 'Edit item', archive: 'Archive', restore: 'Restore', opening: 'Opening stock',
}

export function stockState(item) {
  if (item.archived) return 'archived'
  if (item.balance === 0) return 'out'
  if (item.balance <= item.critical) return 'critical'
  return item.balance <= item.minimum ? 'low' : 'healthy'
}

export function balanceAfter(kind, balance, quantity) {
  if (kind === 'count') return quantity
  const change = kind === 'purchase' ? quantity : -quantity
  return Math.round((balance + change) * 1000) / 1000
}

// The stock ledger stores thousandths. Baristas enter grams and millilitres.
export function portion(unit) {
  if (unit === 'kg' || unit === 'L') return { unit: unit === 'kg' ? 'g' : 'ml', factor: 1000, step: 1 }
  return { unit, factor: 1, step: unit === 'pcs' ? 1 : 0.001 }
}

export function servings(ingredients, stock) {
  if (!ingredients.length) return null
  return Math.min(...ingredients.map(({ id, quantity }) =>
    Math.floor(Math.round((stock[id]?.balance ?? 0) * 1000) / Math.round(quantity * 1000))))
}
