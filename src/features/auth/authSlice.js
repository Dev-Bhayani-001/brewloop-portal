import { releasePush } from '../pwa/push'
import { otpPath } from './localOtp'
import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { apiClient, authApi, clearToken, setToken } from '../../services/apiClient'

export function acceptSession(res) {
  setToken(res.accessToken)
  const user = res.user
  const name = `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email
  return {
    joinedCafeId: res.joinedCafeId,
    stampsClaimed: res.stampsClaimed,
    userId: user.id,
    role: user.role,
    businessId: user.businessId,
    customerId: user.customerId ?? null,
    mustResetPassword: user.mustResetPassword,
    user: { ...user, name },
    accessToken: res.accessToken,
  }
}

export const login = createAsyncThunk(
  'auth/login',
  async ({ identifier, password, challenge, code }, { rejectWithValue }) => {
    try {
      const res = challenge
        ? await apiClient(otpPath + '/verify', { method: 'POST', body: { challenge, code } })
        : await authApi.login(identifier, password)
      return acceptSession(res)
    } catch (err) {
      return rejectWithValue(err.message || 'No account matches that phone or email.')
    }
  },
)

export const setOwnPassword = createAsyncThunk(
  'auth/setOwnPassword',
  async ({ password }, { rejectWithValue }) => {
    try {
      const res = await authApi.firstLogin(password)
      if (res?.accessToken) {
        setToken(res.accessToken)
      }
      return res || true
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to set password')
    }
  },
)

export const changeOwnPassword = createAsyncThunk(
  'auth/changeOwnPassword',
  async ({ currentPassword, newPassword }, { rejectWithValue }) => {
    try {
      const result = await authApi.changePassword(currentPassword, newPassword)
      if (result.accessToken) setToken(result.accessToken)
      return true
    } catch (err) {
      return rejectWithValue(err.message || 'Your current password is incorrect.')
    }
  },
)

export const restoreSession = createAsyncThunk(
  'auth/restoreSession',
  async (_, { rejectWithValue }) => {
    try {
      const user = await authApi.getMe()
      const name = `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email
      return {
        userId: user.id,
        role: user.role,
        businessId: user.businessId,
        customerId: user.customerId ?? null,
        mustResetPassword: user.mustResetPassword,
        user: { ...user, name },
      }
    } catch (err) {
      clearToken()
      return rejectWithValue(err.message || 'Session expired')
    }
  },
)

const authSlice = createSlice({
  name: 'auth',
  initialState: { session: null, status: 'idle', error: null },
  reducers: {
    brandSaved(state, { payload }) {
      const business = state.session?.user?.business
      if (business?.id === payload.id) {
        business.tone = payload.tone
        business.tagline = payload.tagline
        business.logoUrl = payload.logoUrl
      }
    },
    accessUpdated(state, { payload }) {
      const session = state.session
      if (session?.userId === payload.id) {
        if (payload.business) session.user.business = payload.business
        session.user.canBill = payload.canBill
        session.user.canEditCustomers = payload.canEditCustomers
        session.user.emailVerified = payload.emailVerified
      }
    },
    cafeOpened(state, action) {
      state.session = action.payload
      state.status = 'idle'
      state.error = null
    },
    loggedOut(state) {
      clearToken()
      state.session = null
      state.error = null
      state.status = 'idle'
    },
    errorCleared(state) {
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(login.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(login.fulfilled, (state, action) => {
        state.status = 'idle'
        state.session = action.payload
      })
      .addCase(login.rejected, (state, action) => {
        state.status = 'idle'
        state.error = action.payload ?? 'Something went wrong. Try again.'
      })
      .addCase(setOwnPassword.pending, (state) => {
        state.status = 'loading'
      })
      .addCase(setOwnPassword.fulfilled, (state, action) => {
        state.status = 'idle'
        if (state.session) {
          state.session.mustResetPassword = false
          if (action.payload?.accessToken) {
            state.session.accessToken = action.payload.accessToken
          }
        }
      })
      .addCase(restoreSession.fulfilled, (state, action) => {
        if (action.payload) {
          state.session = action.payload
        }
      })
      .addCase(restoreSession.rejected, (state) => {
        state.session = null
      })
  },
})

export const { brandSaved, accessUpdated, cafeOpened, loggedOut, errorCleared } = authSlice.actions
export default authSlice.reducer

// Send the current bearer before clearing this till, even when offline.
export const signOut = () => dispatch => {
  apiClient('/auth/logout', { method: 'POST', keepalive: true }).catch(() => {
    // A network failure must never leave this shared till signed in.
  })
  releasePush().catch(() => {})
  dispatch(loggedOut())
}
