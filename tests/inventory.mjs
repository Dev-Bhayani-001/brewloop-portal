import test from 'node:test'
import assert from 'node:assert/strict'
import { stockState, balanceAfter } from '../src/features/inventory/stock.js'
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
