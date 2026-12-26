import assert from 'node:assert/strict'
import test from 'node:test'
import { configureStore } from '@reduxjs/toolkit'
import { createServer } from 'vite'
import { signInDestination } from '../src/utils/permissions.js'

test('login preserves a private link, prioritizes password changes and rejects off-site destinations', () => {
  const link = { pathname: '/customers', search: '?add=1', hash: '' }
  assert.deepEqual(signInDestination({ role: 'staff' }, link), link)
  assert.equal(signInDestination({ role: 'staff', mustResetPassword: true }, link), '/set-password')
  for (const pathname of ['//other.test', '/\\other.test', 'https://other.test', '/ /', null]) {
    assert.equal(signInDestination({ role: 'customer' }, { pathname }), '/portal/loyalty')
  }
  assert.equal(signInDestination({ role: 'platform_admin' }), '/admin')
})

test('rejected edits leave server-backed records unchanged and status updates keep café totals', async (t) => {
  const vite = await createServer({ cacheDir: 'node_modules/.vite-test-roles', optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false }, configFile: false })
  t.after(() => vite.close())
  const load = path => vite.ssrLoadModule('/src/' + path + '.js')
  const { adminApi, menuApi, customersApi, offersApi } = await load('services/apiClient')
  const admin = await load('features/admin/adminSlice')
  const menu = await load('features/menu/menuSlice')
  const offers = await load('features/offers/offersSlice')
  const customers = await load('features/customers/customersSlice')
  const store = configureStore({ reducer: {
    admin: admin.default, menu: menu.default, offers: offers.default, customers: customers.default,
  } })
  const cafe = { id: 'a', status: 'active', customerCount: 6, monthBills: 2, monthSales: 300 }
  adminApi.getBusinesses = async () => [cafe]
  await store.dispatch(admin.fetchBusinesses()).unwrap()
  const fail = async () => { throw new Error('Permission denied') }
  adminApi.updateBusinessStatus = adminApi.updateMember = menuApi.updateItem = customersApi.updateCustomer = offersApi.updateOffer = fail
  const pause = () => admin.updateBusinessStatusThunk({ id: 'a', status: 'paused' })
  adminApi.inviteMember = async () => ({ id: 'u', firstName: 'Demo', temporaryPassword: 'initial' })
  const created = await store.dispatch(admin.inviteMemberThunk({ name: 'Demo' })).unwrap()
  assert.equal(created.temporaryPassword, 'initial')
  assert.equal('temporaryPassword' in store.getState().admin.users[0], false)
  const original = store.getState()
  for (const edit of [
    pause(), admin.updateMemberThunk({ id: 'u', data: { resetPassword: true } }),
    menu.saveItemThunk({ id: 'i' }), customers.updateCustomerThunk({ id: 'c', data: {} }),
    offers.saveOfferThunk({ id: 'o' }),
  ]) {
    await assert.rejects(store.dispatch(edit).unwrap(), reason => reason === 'Permission denied')
    assert.deepEqual(store.getState(), original)
  }
  adminApi.updateMember = async () => ({ id: 'u', firstName: 'Demo', temporaryPassword: 'replacement' })
  const reset = await store.dispatch(admin.updateMemberThunk({ id: 'u', data: { resetPassword: true } })).unwrap()
  assert.equal(reset.temporaryPassword, 'replacement')
  assert.equal('temporaryPassword' in store.getState().admin.users[0], false)
  offersApi.createOffer = async body => ({ ...body, id: 'new' })
  const saved = await store.dispatch(offers.saveOfferThunk({ validFrom: '2026-12-26', validTo: '' })).unwrap()
  assert.equal(saved.validFrom, '2026-12-26')
  assert.equal(saved.validTo, null)
  adminApi.updateBusinessStatus = async () => ({ id: 'a', status: 'paused' })
  await store.dispatch(pause()).unwrap()
  assert.deepEqual(store.getState().admin.businesses, [{ ...cafe, status: 'paused' }])
})
