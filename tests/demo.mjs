import { test } from 'node:test'
import assert from 'node:assert/strict'
import { demoTotals } from '../src/features/onboarding/demoTotals.js'

test('claim preserves the guest sale and first-day revenue stays separate', () => {
  assert.deepEqual(demoTotals(1, 180), demoTotals(2, 180))
  assert.deepEqual(demoTotals(3, 180), { paid: 2, net: 360, returning: 180, discount: 0 })
})

test('reward is free and restart resets every metric', () => {
  assert.deepEqual(demoTotals(5, 90), { paid: 3, net: 270, returning: 180, discount: 90 })
  assert.deepEqual(demoTotals(0, 90), { paid: 0, net: 0, returning: 0, discount: 0 })
})
