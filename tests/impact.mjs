import assert from 'node:assert/strict'
import test from 'node:test'
import { estimateImpact } from '../src/features/analytics/impact.js'

test('ROI uses net sales and subtracts extra costs once', () => {
  assert.deepEqual(estimateImpact(10000, '20', '50', '500'), { roi: 1, profit: 500, breakEven: 1000 })
  assert.equal(estimateImpact(0, 20, 50, 500).roi, -1)
  assert.equal(estimateImpact(1000, 100, 0, 20).breakEven, null)
})

test('ROI needs explicit valid assumptions and nonzero cost', () => {
  for (const inputs of [['',50,100],[20,'',100],[10,50,0],[101,20,10],[2,-1,10],[50,50,'x']]) {
    assert.equal(estimateImpact(1000, ...inputs), null)
  }
})
