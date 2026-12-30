import assert from 'node:assert/strict'
import test from 'node:test'
import { createServer } from 'vite'

test('wallet uses linked memberships and replaces old balances on refresh', async (t) => {
  const vite = await createServer({ cacheDir: 'node_modules/.vite-test-wallet', optimizeDeps: { noDiscovery: true }, configFile: false, server: { middlewareMode: true, ws: false, hmr: false } })
  t.after(() => vite.close())
  const load = (name) => vite.ssrLoadModule('/src/' + name + '.js')
  const { store } = await load('app/store')
  const { selectWallet, selectAllCustomerBills } = await load('app/selectors')
  const { fetchPortalData } = await load('features/loyalty/portalThunks')
  const { portalApi } = await load('services/apiClient')
  const { login } = await load('features/auth/authSlice')
  store.dispatch(login.fulfilled({ role: 'customer', userId: 'guest' }))
  const wallet = ['a', 'b'].map((id, i) => ({
    business: { id, name: id }, customerId: 'guest-' + id, customerName: 'Guest',
    card: { id: 'card-' + id }, availableRewards: [],
    offers: [{ id: 'offer-' + id, currentStamps: i + 1, threshold: 5, ruleType: 'item_count',
      scopeType: 'category', scopeId: id, rewardType: 'free_item' }],
  }))
  wallet[0].upcomingRewards = [{ id: 'future', name: 'Tea', offerId: 'offer-a', availableOn: '2099-01-01' }]
  portalApi.getWallet = async () => wallet
  portalApi.getBills = async () => wallet.map(({ business, customerId }) => ({
    business, customerId, id: business.id, status: 'active', createdAt: '2026-01-01',
  }))
  portalApi.getCafeMenu = async (id) => ({ business: { id }, categories: [{ id, name: 'Coffee' }], items: [] })
  await store.dispatch(fetchPortalData()).unwrap()
  const cards = selectWallet(store.getState()).cards
  assert.equal(cards.length, 2)
  for (const [i, row] of wallet.entries()) {
    const entry = cards.find(c => c.business.id === row.business.id)
    assert.equal(entry.card.id, row.card.id)
    assert.equal(entry.upcomingRewards.length, i === 0 ? 1 : 0)
    assert.equal(entry.availableRewards.length, 0)
    assert.equal(entry.offerProgress[0].count, i + 1)
    assert.equal(entry.lookups.categoriesById[row.business.id].name, 'Coffee')
  }
  assert.equal(selectAllCustomerBills(store.getState()).length, 2)
  portalApi.getWallet = async () => []
  await store.dispatch(fetchPortalData()).unwrap()
  assert.equal(selectWallet(store.getState()).cards.length, 0)
  assert.equal(selectAllCustomerBills(store.getState()).length, 0)
})

test('counter previews respect IST midnight, the unlock date and fully discounted bills', async t => {
  const vite = await createServer({ cacheDir: 'node_modules/.vite-test-visits', optimizeDeps: { noDiscovery: true }, configFile: false, server: { middlewareMode: true, ws: false, hmr: false } })
  t.after(() => vite.close())
  const { unitsEarned, isRewardReady, cafeDay, computeRewardDiscount } = await vite.ssrLoadModule('/src/features/offers/offersEngine.js')
  assert.equal(cafeDay('2026-11-30T18:29:59Z'), '2026-11-30')
  assert.equal(cafeDay('2026-11-30T18:30:00Z'), '2026-12-01')
  const offer = { active: true, ruleType: 'bill_count', scopeType: 'bill' }
  const bill = { lines: [{ quantity: 3 }], subtotal: 450, total: 0 }
  assert.equal(computeRewardDiscount({ offer: { rewardType: 'percent_off', rewardValue: 50 }, lines: bill.lines, subtotal: 2.01 }), 1.01)
  assert.equal(unitsEarned(offer, bill, {}), 0)
  assert.equal(unitsEarned(offer, { ...bill, total: 450 }, {}), 1)
  assert.equal(isRewardReady({ status: 'available', availableOn: '2099-01-01' }), false)
  assert.equal(isRewardReady({ status: 'available', availableOn: cafeDay() }), true)
  assert.equal(isRewardReady({ status: 'cancelled' }), false)
})
