export async function directory(api, signal) {
  const customers = []
  let total
  do {
    signal.throwIfAborted()
    const page = await api.getCustomers({ offset: customers.length, limit: 100 })
    total ??= page.total
    if (total !== page.total || (!page.items.length && total)) throw new Error('Directory changed')
    customers.push(...page.items)
  } while (customers.length < total)
  if (new Set(customers.map(c => c.id)).size !== total) throw new Error('Incomplete directory')
  return customers
}
