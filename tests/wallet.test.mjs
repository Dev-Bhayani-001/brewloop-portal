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
    assert.equal(entry.offerProgress[0].count, i + 1)
    assert.equal(entry.lookups.categoriesById[row.business.id].name, 'Coffee')
  }
  assert.equal(selectAllCustomerBills(store.getState()).length, 2)
  portalApi.getWallet = async () => []
  await store.dispatch(fetchPortalData()).unwrap()
  assert.equal(selectWallet(store.getState()).cards.length, 0)
  assert.equal(selectAllCustomerBills(store.getState()).length, 0)
})
