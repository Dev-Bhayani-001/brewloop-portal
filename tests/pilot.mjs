import test from 'node:test'
import assert from 'node:assert/strict'
import { pilot } from '../src/utils/pilot.js'

const base = { ticket: 200, margin: 60, visits: 20, rewards: 600, fee: 900 }
test('monthly contribution deducts rewards and fees once', () => {
  assert.deepEqual(pilot(base), { breakEven: 13, net: 900, gross: 4000 })
  assert.equal(pilot({ ...base, visits: 0 }).net, -1500)
})
test('whole visits cover costs even with fractional rupee margins', () => {
  assert.equal(pilot({ ...base, ticket: 125, margin: 33 }).breakEven, 37)
  assert.equal(pilot({ ...base, rewards: 0, fee: 0 }).breakEven, 0)
  assert.equal(pilot({ ...base, visits: 10, fee: 600 }).net, 0)
})
