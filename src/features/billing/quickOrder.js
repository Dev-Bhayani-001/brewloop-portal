export const MAX_QUANTITY = 99

export function repeatLines(bill, items, categories) {
  return bill?.status === 'active' ? currentLines(bill.lines?.map(l => ({ ...l, quantity: l.quantity - (l.returned || 0) })).filter(l => l.quantity > 0), items, categories) : null
}

export function currentLines(order, items, categories) {
  if (!order?.length) return null
  const lines = []
  for (const { itemId, quantity } of order) {
    const item = items[itemId]
    if (!item?.active || !categories[item.categoryId]?.active ||
        !Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) return null
    lines.push({ itemId, quantity, name: item.name, unitPrice: item.price })
  }
  return lines
}

export function quickPicks(items, bills) {
  const counts = new Map()
  for (const bill of bills) {
    if (bill.status !== 'active') continue
    for (const line of bill.lines) {
      const kept = line.quantity - (line.returned || 0)
      if (kept > 0) counts.set(line.itemId, (counts.get(line.itemId) || 0) + kept)
    }
  }
  return items.filter(item => counts.has(item.id))
    .sort((a, b) => counts.get(b.id) - counts.get(a.id)).slice(0, 4)
}

export function searchChoice(query, visible) {
  const name = query.trim().toLowerCase()
  if (!name) return null
  if (visible.length === 1) return visible[0]
  const matches = visible.filter(item => item.name.toLowerCase() === name)
  return matches.length === 1 ? matches[0] : null
}
