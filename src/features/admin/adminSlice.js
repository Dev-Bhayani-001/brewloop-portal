import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { adminApi } from '../../services/apiClient'
import { fetchPortalData } from '../loyalty/portalThunks'

export const fetchBusinesses = createAsyncThunk(
  'admin/fetchBusinesses',
  async (_, { rejectWithValue }) => {
    try {
      return await adminApi.getBusinesses()
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)

export const createBusinessThunk = createAsyncThunk(
  'admin/createBusinessThunk',
  async (data, { rejectWithValue }) => {
    try {
      return await adminApi.createBusiness(data)
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)

export const updateBusinessPlanThunk = createAsyncThunk(
  'admin/updateBusinessPlanThunk',
  async ({ id, plan }, { rejectWithValue }) => {
    try {
      return await adminApi.updateBusinessPlan(id, plan)
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)

export const updateBusinessStatusThunk = createAsyncThunk(
  'admin/updateBusinessStatusThunk',
  async ({ id, status }, { rejectWithValue }) => {
    try {
      return await adminApi.updateBusinessStatus(id, status)
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)

export const fetchMembers = createAsyncThunk(
  'admin/fetchMembers',
  async (businessId, { rejectWithValue }) => {
    try {
      return await adminApi.getMembers(businessId)
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)

export const inviteMemberThunk = createAsyncThunk(
  'admin/inviteMemberThunk',
  async (data, { rejectWithValue }) => {
    try {
      const parts = data.name.trim().split(' ')
      const firstName = parts[0]
      const lastName = parts.slice(1).join(' ') || ''
      const res = await adminApi.inviteMember({
        businessId: data.businessId,
        firstName,
        lastName,
        email: data.email,
        phone: data.phone,
        role: data.role,
      })
      return {
        ...res,
        name: `${res.firstName} ${res.lastName || ''}`.trim(),
      }
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)

export const updateMemberThunk = createAsyncThunk(
  'admin/updateMemberThunk',
  async ({ id, data }, { rejectWithValue }) => {
    try {
      const res = await adminApi.updateMember(id, data)
      return {
        ...res,
        name: `${res.firstName} ${res.lastName || ''}`.trim(),
      }
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)

const adminSlice = createSlice({
  name: 'admin',
  initialState: { businesses: [], users: [], loading: false, error: null },
  reducers: {},
  extraReducers: (builder) => {
    builder
      // Fetch businesses
      .addCase(fetchBusinesses.fulfilled, (state, action) => {
        state.businesses = action.payload
      })
      // Create business
      .addCase(createBusinessThunk.fulfilled, (state, action) => {
        const exists = state.businesses.some((b) => b.id === action.payload.id)
        if (!exists) {
          state.businesses.unshift({ customerCount: 0, monthBills: 0, monthSales: 0, ...action.payload })
        }
      })
      // Update plan & status
      .addCase(updateBusinessPlanThunk.fulfilled, (state, action) => {
        const business = state.businesses.find((b) => b.id === action.payload.id)
        if (business) Object.assign(business, action.payload)
      })
      .addCase(updateBusinessStatusThunk.fulfilled, (state, action) => {
        const business = state.businesses.find((b) => b.id === action.payload.id)
        if (business) Object.assign(business, action.payload)
      })
      // Fetch members
      .addCase(fetchMembers.fulfilled, (state, action) => {
        state.users = action.payload.map((u) => ({
          ...u,
          name: `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.email,
        }))
      })
      // Invite member
      .addCase(inviteMemberThunk.fulfilled, (state, action) => {
        const user = { ...action.payload }
        delete user.temporaryPassword
        state.users.unshift(user)
      })
      // Update member
      .addCase(updateMemberThunk.fulfilled, (state, action) => {
        const user = state.users.find((u) => u.id === action.payload.id)
        if (user) {
          Object.assign(user, action.payload)
          delete user.temporaryPassword
        }
      })
      .addCase(fetchPortalData.fulfilled, (state, action) => {
        if (!action.payload?.wallet) return
        state.businesses = action.payload.wallet.map((w) => w.business)
      })
  },
})

export default adminSlice.reducer
