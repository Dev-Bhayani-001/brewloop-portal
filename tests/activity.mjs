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

import { describeAlert } from '../src/utils/alerts.js'
import { eventTitle } from '../src/utils/activity.js'

test('every detector gives a reviewer a next step, including future unknown rules', () => {
  const rules = ['voids','redemptions','failed_logins','otp_failures','unknown_logins','denials','exports','future']
  assert.equal(new Set(rules.map(rule => describeAlert(rule).title)).size, rules.length)
  for (const rule of rules) assert.ok(describeAlert(rule).guidance)
})

test('export, read and review events identify the action', () => {
  assert.equal(eventTitle({ resource: 'exports', details: { category: 'activity CSV' } }), 'Requested activity CSV')
  assert.equal(eventTitle({ resource: 'views', details: { category: 'wallet' } }), 'Viewed wallet')
  assert.equal(eventTitle({ resource: 'alerts', action: 'acknowledged' }), 'Security alert acknowledged')
})
