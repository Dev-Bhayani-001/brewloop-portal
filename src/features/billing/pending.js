// Keep only the immutable request, scoped to the signed-in operator on this browser.
export function pendingCheckout({ businessId, userId }, storage) {
  if (!businessId || !userId) throw new Error('Missing checkout identity')
  const key = 'brewloop.checkout.' + businessId + '.' + userId
  const read = () => JSON.parse(storage.getItem(key))
  return {
    read,
    begin(customerId, lines, rewardId, expectedTotal, payments) {
      const existing = read()
      if (existing) throw new Error('Unresolved checkout')
      const order = {
        checkoutId: crypto.randomUUID(), customerId, rewardId,
        ...(payments && { payments }),
        ...(expectedTotal == null ? {} : { expectedTotal }),
        lines: lines.map(({ itemId, quantity }) => ({ itemId, quantity })),
      }
      storage.setItem(key, JSON.stringify(order))
      return order
    },
    clear(id) {
      if (read()?.checkoutId === id) storage.removeItem(key)
    },
  }
}
