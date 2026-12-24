import assert from 'node:assert/strict'
import test from 'node:test'
import { configureStore } from '@reduxjs/toolkit'
import { createServer } from 'vite'

test('only confirmed billing operations change the ledger', async (t) => {
  const vite = await createServer({ cacheDir: 'node_modules/.vite-test-billing', optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false }, configFile: false })
  t.after(() => vite.close())
  const load = (path) => vite.ssrLoadModule('/src/' + path + '.js')
  const { billingApi } = await load('services/apiClient')
  const { default: billing } = await load('features/billing/billingSlice')
  const { recordBill, voidBill } = await load('features/billing/billingThunks')
  const store = configureStore({ reducer: { billing, auth: () => ({ session: { userId: 'm' } }) } })
  const input = { customerId: 'c', lines: [{ itemId: 'i', quantity: 1 }] }
  const bill = { id: 'b', status: 'active' }
  const ledger = () => store.getState().billing.bills
  billingApi.recordBill = async () => { throw new Error('offline') }
  assert.ok(recordBill.rejected.match(await store.dispatch(recordBill(input))))
  assert.equal(ledger().length, 0)
  billingApi.recordBill = async () => ({ bill, newRewards: [{}] })
  const saved = await store.dispatch(recordBill(input)).unwrap()
  assert.equal(saved.smsDelivered, false)
  assert.equal(ledger().length, 1)
  const cancel = () => store.dispatch(voidBill({ billId: 'b', reason: 'duplicate' }))
  billingApi.voidBill = async () => { throw new Error('forbidden') }
  assert.ok(voidBill.rejected.match(await cancel()))
  billingApi.voidBill = async () => ({ bill })
  assert.ok(voidBill.rejected.match(await cancel()))
  assert.equal(ledger()[0].status, 'active')
  billingApi.voidBill = async () => ({ bill: { ...bill, status: 'void' } })
  await cancel().unwrap()
  assert.equal(ledger()[0].status, 'void')
})
