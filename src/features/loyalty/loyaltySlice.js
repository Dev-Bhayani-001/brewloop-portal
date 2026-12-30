import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { progressKey } from '../offers/offersEngine'
import { fetchPortalData } from './portalThunks'

import { customersApi } from '../../services/apiClient'

export const fetchCustomerLoyalty = createAsyncThunk(
  'loyalty/fetchCustomer',
  async (customerId, { getState }) => {
    const businessId = getState().auth.session?.businessId
    const { stampProgress, rewards } = await customersApi.getCustomer(customerId)
    if (!Array.isArray(stampProgress) || !Array.isArray(rewards)) {
      throw new Error('Missing loyalty data')
    }
    return { customerId, businessId, stampProgress, rewards }
  },
)

const loyaltySlice = createSlice({
  name: 'loyalty',
  initialState: { progress: {}, rewards: [] },
  reducers: {
    loyaltyUpdated(state, action) {
      const { progressUpdates = [], newRewards = [], rewardChanges = [] } = action.payload
      progressUpdates.forEach((row) => {
        state.progress[progressKey(row.customerId, row.offerId)] = row
      })
      state.rewards.push(...newRewards)
      rewardChanges.forEach((change) => {
        const reward = state.rewards.find((entry) => entry.id === change.id)
        if (reward) Object.assign(reward, change)
      })
    },
  },
  extraReducers: (builder) => {
    builder.addCase(fetchCustomerLoyalty.fulfilled, (state, { payload }) => {
      const { customerId, businessId, stampProgress, rewards } = payload
      for (const [key, row] of Object.entries(state.progress)) {
        if (row.customerId === customerId) delete state.progress[key]
      }
      for (const row of stampProgress) {
        state.progress[progressKey(customerId, row.offerId)] = {
          ...row, customerId, thresholdSnapshot: row.threshold,
        }
      }
      state.rewards = state.rewards.filter((reward) => reward.customerId !== customerId)
      state.rewards.push(...rewards.map((reward) => ({ ...reward, businessId, customerId })))
    })
    builder.addCase(fetchPortalData.fulfilled, (state, action) => {
      if (!action.payload?.wallet) return
      state.progress = {}
      state.rewards = []
      for (const w of action.payload.wallet) {
        for (const o of w.offers || []) {
          if (w.customerId) {
            state.progress[progressKey(w.customerId, o.id)] = {
              customerId: w.customerId,
              offerId: o.id,
              count: o.currentStamps || 0,
              thresholdSnapshot: o.threshold,
            }
          }
        }
        for (const reward of w.upcomingRewards || []) {
          state.rewards.push({ ...reward, businessId: w.business.id, customerId: w.customerId,
            status: 'available', createdAt: reward.availableOn })
        }
        for (const r of w.availableRewards || []) {
          if (!state.rewards.some((existing) => existing.id === r.id)) {
            state.rewards.push({
              id: r.id,
              businessId: w.business.id,
              customerId: w.customerId,
              offerId: r.offerId,
              status: 'available',
              createdAt: r.earnedAt,
            })
          }
        }
      }
    })
  },
})

export const { loyaltyUpdated } = loyaltySlice.actions
export default loyaltySlice.reducer
