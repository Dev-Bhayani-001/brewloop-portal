import test from 'node:test'
import assert from 'node:assert/strict'
import { paymentParts, parseAmount, refundable, refundValue } from '../src/features/billing/payments.js'
import { pendingCheckout } from '../src/features/billing/pending.js'
import { repeatLines } from '../src/features/billing/quickOrder.js'

test('cash, UPI and card must sum to the exact amount collected', () => {
  for (const invalid of ['', '-1', '0.001', 'Infinity', '1e2', '1,000']) assert.equal(parseAmount(invalid), null)
  assert.equal(parseAmount('-4.32', true), -432)
  assert.equal(paymentParts(null, {}, 10), null)
  assert.equal(paymentParts('split', { cash:'1', upi:'0.09' }, 110), null)
  assert.deepEqual(paymentParts('split', { cash:'1', upi:'0.09', card:'0.01' },110), { cash:100, upi:9, card:1 })
  assert.deepEqual(paymentParts(null, {}, 0), { cash:0, upi:0, card:0 })
})

test('discounted units, remaining tender and repeat quantities follow partial refunds', () => {
  const line = { quantity:3, paidPaise:100, itemId:'i', returned:1 }
  assert.deepEqual([0,1,2].map(returned=>refundValue({...line,returned},1)), [33,34,33])
  const bill = { status:'active', payments:{cash:60,upi:40,card:0}, refunds:[{payments:{cash:30,upi:3,card:0}}], lines:[line] }
  assert.deepEqual(refundable(bill),{cash:30,upi:37,card:0})
  assert.equal(repeatLines(bill,{ i:{active:true,categoryId:'c'} },{c:{active:true}})[0].quantity,2)
})

test('an unconfirmed checkout retries its original tender split', () => {
  const values = new Map()
  const pending = pendingCheckout({businessId:'b',userId:'u'}, {getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)})
  const paid = paymentParts('card', {}, 200)
  pending.begin(null, [{itemId:'i',quantity:1}], null, 2, paid)
  assert.deepEqual(pending.read().payments, paid)
})
