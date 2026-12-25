export const units = [
  { value: 'kg', label: 'Kilograms (kg)' },
  { value: 'g', label: 'Grams (g)' },
  { value: 'L', label: 'Litres (L)' },
  { value: 'ml', label: 'Millilitres (ml)' },
  { value: 'pcs', label: 'Pieces (pcs)' },
]

export const actions = {
  purchase: 'Purchase', usage: 'Usage', waste: 'Waste', count: 'Physical count',
  edit: 'Edit item', archive: 'Archive', restore: 'Restore', opening: 'Opening stock',
}

export function stockState(item) {
  if (item.archived) return 'archived'
  if (item.balance === 0) return 'out'
  return item.balance <= item.minimum ? 'low' : 'healthy'
}

export function balanceAfter(kind, balance, quantity) {
  if (kind === 'count') return quantity
  const change = kind === 'purchase' ? quantity : -quantity
  return Math.round((balance + change) * 1000) / 1000
}
