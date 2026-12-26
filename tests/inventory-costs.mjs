import test from 'node:test'
import assert from 'node:assert/strict'
import { recipeCost, totals, margin, refill, unitPrice, money } from '../src/features/inventory/costs.js'

test('one serving uses the ingredient stock units and requires every price', () => {
  const recipe = [{ id: 'beans', quantity: 0.018 }, { id: 'milk', quantity: 0.15 }]
  assert.equal(recipeCost(recipe, { beans: { unitCost: 800 } }), null)
  assert.equal(recipeCost([], {}), null)
  const cost = recipeCost(recipe, { beans: { unitCost: 800 }, milk: { unitCost: 60 } })
  assert.equal(money(cost), '₹23.40')
  assert.equal(margin(180, cost), '87.0%')
  assert.equal(margin(0, cost), '—')
  assert.equal(margin(20, cost), '-17.0%')
  assert.equal(unitPrice(0.00125, 'g'), '₹0.00125/g')
})

test('unpriced sales and waste do not inflate gross profit', () => {
  const menu = [{ sales: 190, revenue: 0, cost: null, covered: 0, sold: 1 }]
  const waste = [{ cost: null, unpriced: 2 }]
  const data = { menu, waste, suppliers: [{ spend: 250 }] }
  assert.equal(totals(data).profit, null)
  assert.equal(totals(data).waste, null)
  menu.push({ sales: 400, revenue: 200, cost: 40, covered: 1, sold: 2 })
  waste.push({ cost: 10, unpriced: 0 })
  assert.deepEqual(totals(data), {
    revenue: 200, cost: 40, sales: 590, covered: 1, sold: 3,
    profit: 160, margin: '80.0%', waste: 10, missing: true, spend: 250,
  })
})

test('refills respect stock units, seven days of demand and the reorder level', () => {
  assert.equal(refill({ unit: 'pcs', minimum: 1, daily: 1.5, balance: 2 }), 9)
  assert.equal(refill({ unit: 'kg', minimum: 1, daily: 0.15, balance: 0.55 }), 0.5)
  assert.equal(refill({ unit: 'L', minimum: 6, daily: 0.6, balance: 2 }), 4)
  assert.equal(refill({ unit: 'L', minimum: 6, daily: 0.6, balance: 10 }), 0)
})
