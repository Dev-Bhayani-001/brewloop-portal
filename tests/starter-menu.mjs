import { test } from 'node:test'
import assert from 'node:assert/strict'
import { starterMenu } from '../src/features/onboarding/starterMenu.js'

const details = { drink: ' Latte ', price: '150', goal: 4 }

test('skipping the menu discards all previously entered drink and reward fields', () => {
  assert.deepEqual(starterMenu(details, false, true), {})
  assert.deepEqual(starterMenu({}, false, false), {})
})

test('adding a drink does not activate the default stamp goal', () => {
  assert.deepEqual(starterMenu(details, true, false), { drink: 'Latte', price: 150 })
})

test('only an explicit reward selection sends a stamp goal', () => {
  assert.deepEqual(starterMenu(details, true, true), { drink: 'Latte', price: 150, goal: 4 })
})
