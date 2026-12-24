import { directory } from './directory'
import { createAsyncThunk, createSlice, nanoid } from '@reduxjs/toolkit'
import { customersApi } from '../../services/apiClient'
import { generateCardNumber } from '../../utils/random'
import { fetchPortalData } from '../loyalty/portalThunks'

export const fetchCustomers = createAsyncThunk(
  'customers/fetchCustomers',
  async (_, { signal, rejectWithValue }) => {
    try {
      const [customers, overview] = await Promise.all([directory(customersApi, signal), customersApi.overview()])
      return { customers, overview }
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)

export const createCustomerThunk = createAsyncThunk(
  'customers/createCustomer',
  async (data, { rejectWithValue }) => {
    try {
      return await customersApi.createCustomer(data)
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)

export const updateCustomerThunk = createAsyncThunk(
  'customers/updateCustomer',
  async ({ id, data }, { rejectWithValue }) => {
    try {
      return await customersApi.updateCustomer(id, data)
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)

const customersSlice = createSlice({
  name: 'customers',
  initialState: { customers: [], cards: [], overview: { stats: {}, rewards: [], offers: {} }, loading: false, error: null },
  reducers: {
    customerAdded: {
      reducer(state, action) {
        const { customer, cardPrefix } = action.payload
        const sequence = state.cards.filter((card) => card.businessId === customer.businessId).length + 1
        state.customers.push(customer)
        state.cards.push({
          id: `${customer.id}_card`,
          businessId: customer.businessId,
          customerId: customer.id,
          cardNumber: generateCardNumber(cardPrefix, sequence),
          qrToken: `blq_${nanoid(12)}`,
          status: 'active',
          issuedAt: customer.createdAt,
        })
      },
      prepare({ customer, cardPrefix }) {
        return {
          payload: {
            cardPrefix,
            customer: { id: `cus_${nanoid(8)}`, createdAt: new Date().toISOString(), ...customer },
          },
        }
      },
    },
    customerUpdated(state, action) {
      const customer = state.customers.find((entry) => entry.id === action.payload.id)
      if (customer) Object.assign(customer, action.payload)
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCustomers.pending, (state, action) => {
        state.request = action.meta.requestId
        state.loading = true
        state.error = null
      })
      .addCase(fetchCustomers.rejected, (state, action) => {
        if (action.meta.requestId !== state.request) return
        state.loading = false
        state.error = 'Could not refresh customer and reward totals.'
      })
      .addCase(fetchCustomers.fulfilled, (state, action) => {
        if (action.meta.requestId !== state.request) return
        state.loading = false
        state.customers = action.payload.customers
        state.overview = action.payload.overview
        state.cards = state.customers.flatMap(c => c.card ? [c.card] : [])
      })
      .addCase(createCustomerThunk.fulfilled, (state, action) => {
        const customer = { ...action.payload }
        delete customer.claimCode
        state.customers.unshift(customer)
        if (action.payload.card) {
          state.cards.unshift(action.payload.card)
        }
      })
      .addCase(updateCustomerThunk.fulfilled, (state, action) => {
        const cust = state.customers.find((c) => c.id === action.payload.id)
        if (cust) Object.assign(cust, action.payload)
      })
      .addCase(fetchPortalData.fulfilled, (state, action) => {
        if (!action.payload?.wallet) return
        state.customers = action.payload.wallet.map((w) => ({
          id: w.customerId, businessId: w.business.id, name: w.customerName, marketingSms: w.marketingSms === true,
        }))
        state.cards = action.payload.wallet.flatMap((w) =>
          w.card ? [{ ...w.card, customerId: w.customerId, businessId: w.business.id }] : [],
        )
      })
  },
})

export const { customerAdded, customerUpdated } = customersSlice.actions
export default customersSlice.reducer
