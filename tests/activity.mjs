import test from 'node:test'
import assert from 'node:assert/strict'
import { activityCsv, detailValue } from '../src/utils/activity.js'

test('page exports escape spreadsheet formulas and quote commas', () => {
  const csv = activityCsv([{ actor: '  =1+2', cafe: 'A, "B"', details: { total: 124 } }])
  assert.ok(csv.includes("'  =1+2"))
  assert.ok(csv.includes('"A, ""B"""'))
  assert.ok(csv.includes('""total"":124'))
})

test('change pairs show old and new, including false and zero', () => {
  assert.equal(detailValue([false,true]),'false → true')
  assert.equal(detailValue([4,0]),'4 → 0')
})
