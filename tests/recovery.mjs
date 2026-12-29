import test from 'node:test'
import assert from 'node:assert/strict'
import { pendingCheckout } from '../src/features/billing/pending.js'
import { directory } from '../src/features/customers/directory.js'

function storage() {
  const data = new Map()
  return {
    setItem: (key, value) => data.set(key, value),
    getItem: key => data.get(key) ?? null,
    removeItem: key => data.delete(key),
  }
}
const session = { businessId: 'cafe', userId: 'operator' }
const lines = [{ itemId: 'coffee', quantity: 2, name: 'Do not store', price: 100 }]

test('store only checkout request fields and recover the same key across reloads', () => {
  const local = storage()
  const order = pendingCheckout(session, local).begin('customer', lines, 'reward')
  const next = pendingCheckout(session, local)
  assert.deepEqual(next.read(), order)
  assert.deepEqual(order.lines, [{ itemId: 'coffee', quantity: 2 }])
  assert.throws(() => next.begin('another', lines))
  next.clear('older receipt')
  assert.deepEqual(next.read(), order)
  next.clear(order.checkoutId)
  assert.equal(next.read(), null)
  assert.notEqual(next.begin('customer', lines).checkoutId, order.checkoutId)
})

test('unresolved sales stay separate by café and operator', () => {
  const local = storage()
  pendingCheckout(session, local).begin('customer', lines)
  assert.equal(pendingCheckout({ ...session, businessId: 'another' }, local).read(), null)
  assert.equal(pendingCheckout({ ...session, userId: 'another' }, local).read(), null)
})

test('directory requests every offset and rejects overlapping pages', async () => {
  const signal = new AbortController().signal
  const customers = Array.from({ length: 215 }, (_, id) => ({ id }))
  const getCustomers = async ({ offset, limit }) => ({ total: customers.length, items: customers.slice(offset, offset + limit) })
  assert.deepEqual(await directory({ getCustomers }, signal), customers)
  await assert.rejects(directory({ getCustomers: () => getCustomers({ offset: 0, limit: 100 }) }, signal))
})

test('walk-in recovery keeps the explicit null and original checkout ID', () => {
  const local = storage()
  const sale = pendingCheckout(session, local).begin(null, lines, undefined, 200)
  const retry = pendingCheckout(session, local).read()
  assert.deepEqual(retry, {
    customerId: null, checkoutId: sale.checkoutId, expectedTotal: 200,
    lines: [{ itemId: 'coffee', quantity: 2 }],
  })
})
