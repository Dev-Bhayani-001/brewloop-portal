const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 2, maximumFractionDigits: 2 })
const precise = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 6 })

export const money = n => n == null ? '—' : rupees.format(n)
export const unitPrice = (n, unit) => (n < 1 ? precise : rupees).format(n) + '/' + unit
export const margin = (revenue, cost) => revenue > 0 && cost != null
  ? ((revenue - cost) / revenue * 100).toFixed(1) + '%' : '—'

export function recipeCost(ingredients, stock) {
  if (!ingredients.length || ingredients.some(row => stock[row.id]?.unitCost == null)) return null
  return ingredients.reduce((sum, row) => sum + row.quantity * stock[row.id].unitCost, 0)
}

export function totals({ menu, waste, suppliers }) {
  const sum = (rows, key) => rows.reduce((total, row) => total + (row[key] ?? 0), 0)
  const cost = menu.some(row => row.cost != null) ? sum(menu, 'cost') : null
  const revenue = sum(menu, 'revenue')
  return {
    revenue, cost, sales: sum(menu, 'sales'), covered: sum(menu, 'covered'), sold: sum(menu, 'sold'),
    profit: cost == null ? null : revenue - cost, margin: margin(revenue, cost),
    waste: waste.length && waste.every(row => row.cost == null) ? null : sum(waste, 'cost'),
    missing: waste.some(row => row.unpriced > 0), spend: sum(suppliers, 'spend'),
  }
}

export function refill({ unit, minimum, balance, daily }) {
  const scale = unit === 'pcs' ? 1 : 1000
  const target = Math.max(7 * daily, minimum)
  return Math.max(0, Math.ceil(Number(((target - balance) * scale).toFixed(6))) / scale)
}
