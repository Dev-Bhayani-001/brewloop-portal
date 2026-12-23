// First-ever visit needs earlier receipts too. Bound downloads for the local pilot.
export async function loadHistory(getBills, signal) {
  const bills = []
  let first
  for (let page = 1; ; page++) {
    signal.throwIfAborted()
    const result = await getBills({ filter: 'all', limit: 100, page })
    first ??= result
    if (first.total > 2500 || page > 25) throw new RangeError('Pilot limit')
    if (['total', 'activeCount', 'activeTotal', 'discounts'].some(key => first[key] !== result[key])) {
      throw new Error('Ledger changed')
    }
    bills.push(...result.items)
    if (page >= first.totalPages) break
  }
  const active = bills.filter(bill => bill.status === 'active')
  if (bills.length !== first.total || new Set(bills.map(bill => bill.id)).size !== first.total ||
    active.length !== first.activeCount ||
    Math.round(active.reduce((sum, bill) => sum + bill.total, 0) * 100) !== Math.round(first.activeTotal * 100)) {
    throw new Error('Incomplete ledger')
  }
  return bills
}
