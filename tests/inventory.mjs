import test from 'node:test'
import assert from 'node:assert/strict'
import { stockState, balanceAfter, portion, servings } from '../src/features/inventory/stock.js'
import { can } from '../src/utils/permissions.js'

test('inventory is limited to managers', () => {
  assert.ok(can('manager','inventory'))
  for (const role of ['staff','customer','platform_admin']) assert.equal(can(role,'inventory'),false)
})

test('low and empty are separate filters and exclude archived stock', () => {
  assert.equal(stockState({ balance: 1, minimum: 0.5 }), 'healthy')
  assert.equal(stockState({ balance: 0.5, minimum: 0.5 }), 'low')
  assert.equal(stockState({ balance: 0, minimum: 0 }), 'out')
  assert.equal(stockState({ balance: 0, minimum: 8, archived: true }), 'archived')
})

test('balance previews preserve fractional units and physical counts replace stock', () => {
  assert.equal(balanceAfter('purchase',0.1,0.2),0.3)
  assert.equal(balanceAfter('usage',2,0.001),1.999)
  assert.equal(balanceAfter('waste',1,2),-1)
  assert.equal(balanceAfter('count',20,0),0)
})

test('refill levels are inclusive, optional and separate from zero', () => {
  const state = balance => stockState({ balance, minimum: 2, critical: 1 })
  assert.deepEqual([3, 2, 1, 0.01, 0].map(state), ['healthy', 'low', 'critical', 'critical', 'out'])
  assert.equal(stockState({ balance: 0.01, minimum: 1, critical: 0 }), 'low')
})

test('recipe estimates use the limiting ingredient and exact thousandths', () => {
  assert.equal(portion('kg').factor, 1000)
  assert.equal(portion('L').unit, 'ml')
  assert.equal(portion('pcs').step, 1)
  const recipe = [{ id: 'milk', quantity: 0.1 }, { id: 'cup', quantity: 1 }]
  const stock = { milk: { balance: 0.3 }, cup: { balance: 4 } }
  assert.equal(servings(recipe, stock), 3)
  stock.cup.balance = 2
  assert.equal(servings(recipe, stock), 2)
  assert.equal(servings(recipe, {}), 0)
  assert.equal(servings([], stock), null)
})
