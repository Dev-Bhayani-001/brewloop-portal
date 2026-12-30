import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { billingApi } from '../../services/apiClient'
import { fetchPortalData } from '../loyalty/portalThunks'

export const fetchBills = createAsyncThunk(
  'billing/fetchBills',
  async (query, { rejectWithValue }) => {
    try {
      const res = await billingApi.getBills(query)
      return res.items || res
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)

const billingSlice = createSlice({
  name: 'billing',
  initialState: { bills: [], loading: false, error: null },
  reducers: {
    billAdded(state, action) {
      const b = action.payload
      if (state.bills.some((bill) => bill.id === b.id)) return
      state.bills.unshift({
        ...b,
        lines: b.lines || b.items || [],
      })
    },
    billRefunded(state, action) {
      const index = state.bills.findIndex(bill => bill.id === action.payload.id)
      if (index !== -1) state.bills[index] = action.payload
    },
    billVoided(state, action) {
      const bill = state.bills.find((entry) => entry.id === action.payload.billId)
      if (!bill) return
      bill.status = 'void'
      bill.voidedAt = new Date().toISOString()
      bill.voidedBy = action.payload.userId
      bill.prepared = action.payload.prepared
      bill.voidReason = action.payload.reason
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchBills.fulfilled, (state, action) => {
        state.bills = (action.payload || []).map((b) => ({
          ...b,
          lines: b.lines || b.items || [],
        }))
      })
      .addCase(fetchPortalData.fulfilled, (state, action) => {
        if (!action.payload?.bills) return
        state.bills = action.payload.bills.map((b) => ({
          ...b,
          lines: b.lines || b.items || [],
          businessId: b.business?.id,
        }))
      })
  },
})

export const { billAdded, billVoided, billRefunded } = billingSlice.actions
export default billingSlice.reducer
