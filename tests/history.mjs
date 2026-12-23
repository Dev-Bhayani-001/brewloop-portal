import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHistory } from '../src/features/analytics/history.js'

const signal = new AbortController().signal
const getPage = ({ page }) => ({
  total: 2, activeTotal: 100, activeCount: 1, totalPages: 2,
  items: [{ id: page, total: 100, status: page === 1 ? 'active' : 'void' }],
})
test('history includes voids but reconciles only active sales', async () => {
  assert.equal((await loadHistory(getPage, signal)).length, 2)
})
test('rejects overlapping pages, incomplete totals and oversized histories', async () => {
  await assert.rejects(loadHistory(() => getPage({ page: 1 }), signal))
  await assert.rejects(loadHistory(q => ({ ...getPage(q), activeTotal: 120 }), signal))
  await assert.rejects(loadHistory(() => ({ total: 2501 }), signal), RangeError)
})
