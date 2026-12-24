import test from 'node:test'
import assert from 'node:assert/strict'
import { audiences, reminder } from '../src/features/loyalty/retention.js'
import { cafeTone } from '../src/utils/brand.js'

test('inactivity is inclusive and excludes members without a purchase', () => {
  for (const days of [14, 30, 60]) {
    const away = audiences(days)[3]
    assert.equal(away.match({ daysAway: null }), false)
    assert.equal(away.match({ daysAway: days - 1 }), false)
    assert.equal(away.match({ daysAway: days }), true)
  }
})

test('overlapping groups draft different messages for the same person', () => {
  const row = { name: 'Dhruv Shah', visits: 5, rewards: 1, offer: 'Chai club', daysAway: 40 }
  assert.deepEqual(audiences(30).map(group => group.match(row)), [true,true,false,true,false,true])
  assert.match(reminder(row, 'Ember', 0), /Dhruv.*Ember.*Chai club/)
  assert.match(reminder(row, 'Ember', 1), /reward waiting/)
})

test('saved colours survive wallet reorder and unexpected values fall back', () => {
  assert.equal(cafeTone({ tone: 'berry' }, 'tone-brass'), 'tone-berry')
  assert.equal(cafeTone({ tone: 'invalid' }, 'tone-moss'), 'tone-moss')
})
