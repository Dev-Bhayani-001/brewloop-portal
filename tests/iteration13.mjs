import test from 'node:test'
import assert from 'node:assert/strict'
import { currentLines, quickPicks, repeatLines, searchChoice } from '../src/features/billing/quickOrder.js'
import { pendingCheckout } from '../src/features/billing/pending.js'
import { receiptClaims } from '../src/features/billing/receiptClaims.js'
import { formatCurrency } from '../src/utils/format.js'

const coffee = { id: 'c', name: 'Coffee', price: 105.25, categoryId: 'drinks', active: true }
const mocha = { ...coffee, id: 'm', name: 'Mocha coffee' }
const menu = { c: coffee, m: mocha }
const categories = { drinks: { active: true } }
const lines = [{ itemId: 'c', quantity: 2, unitPrice: 99, name: 'Old name' }]
const bill = { status: 'active', lines, rewardId: 'old', discount: 99 }

test('repeat uses current names and prices and drops the old reward', () => {
  assert.deepEqual(repeatLines(bill, menu, categories), [
    { itemId: 'c', quantity: 2, unitPrice: 105.25, name: 'Coffee' },
  ])
  assert.equal(lines[0].unitPrice, 99)
  assert.equal(formatCurrency(105.25), '₹105.25')
  assert.equal(formatCurrency(105), '₹105')
})

test('voids, unavailable items, closed categories and invalid quantities block the entire repeat', () => {
  assert.equal(repeatLines({ ...bill, status: 'void' }, menu, categories), null)
  assert.equal(currentLines(lines, menu, { drinks: { active: false } }), null)
  assert.equal(currentLines(lines, { c: { ...coffee, active: false } }, categories), null)
  assert.equal(currentLines([...lines, { itemId: 'missing', quantity: 1 }], menu, categories), null)
  for (const quantity of [0, 1.5, 100]) {
    assert.equal(currentLines([{ itemId: 'c', quantity }], menu, categories), null)
  }
})

test('quick picks count units on active bills and Enter needs one clear match', () => {
  const items = [coffee, mocha]
  const orders = [bill, { status: 'active', lines: [{ itemId: 'm', quantity: 3 }] },
    { status: 'void', lines: [{ itemId: 'c', quantity: 9 }] }]
  assert.deepEqual(quickPicks(items, orders), [mocha, coffee])
  assert.equal(searchChoice(' ', [coffee]), null)
  assert.equal(searchChoice('cof', items), null)
  assert.equal(searchChoice(' Coffee ', items), coffee)
  assert.equal(searchChoice('Coffee', [coffee, { ...coffee }]), null)
  assert.equal(searchChoice('moch', [mocha]), mocha)
})

test('checkout recovery keeps the expected price but never a receipt code or customer name', () => {
  let serialized = null
  const journal = pendingCheckout({ businessId: 'cafe', userId: 'staff' }, {
    setItem: (_, value) => { serialized = value }, getItem: () => serialized,
  })
  const order = journal.begin('guest', [{ ...lines[0], claimCode: 'private' }], undefined, 210.5)
  assert.deepEqual(journal.read(), {
    checkoutId: order.checkoutId, customerId: 'guest', expectedTotal: 210.5,
    lines: [{ itemId: 'c', quantity: 2 }],
  })
})

test('receipt codes expire per customer and disappear on operator change', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const till = receiptClaims()
  till.remember('a', 'old')
  assert.equal(receiptClaims().read('a'), undefined)
  t.mock.timers.tick(60_000)
  till.remember('a', 'replacement')
  till.remember('b', 'other')
  t.mock.timers.tick(14 * 60_000)
  assert.equal(till.read('a'), 'replacement')
  t.mock.timers.tick(60_000)
  assert.equal(till.read('a'), undefined)
  assert.equal(till.read('b'), undefined)
  till.remember('a', 'next')
  till.clear()
  assert.equal(till.read('a'), undefined)
})
