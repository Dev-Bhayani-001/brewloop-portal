import test from 'node:test'
import assert from 'node:assert/strict'
import { posterReward } from '../src/features/onboarding/poster.js'

const item = { id: 'a', active: true, name: 'Cold brew' }
const offer = { scopeId: 'a', active: true, scopeType: 'item', ruleType: 'item_count', rewardType: 'free_item', threshold: 5 }

test('poster reflects the current drink name and stamp threshold', () => {
  assert.deepEqual(posterReward([item], [offer]), { drink: 'Cold brew', goal: 5 })
})
test('poster hides paused or conditional rewards and unavailable items', () => {
  for (const change of [{ active: false }, { rewardCap: 100 }, { minBillValue: 300 },
    { validTo: '2026-01-01' }, { scopeId: 'b' }, { rewardType: 'flat_off' }]) {
    assert.equal(posterReward([item], [{ ...offer, ...change }]), null)
  }
  assert.equal(posterReward([{ ...item, active: false }], [offer]), null)
})
