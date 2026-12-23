import { combineReducers, configureStore } from '@reduxjs/toolkit'

import adminReducer from '../features/admin/adminSlice'
import authReducer, { loggedOut } from '../features/auth/authSlice'
import billingReducer from '../features/billing/billingSlice'
import customersReducer from '../features/customers/customersSlice'
import loyaltyReducer from '../features/loyalty/loyaltySlice'
import messagingReducer from '../features/loyalty/messagingSlice'
import menuReducer from '../features/menu/menuSlice'
import offersReducer from '../features/offers/offersSlice'
import uiReducer from '../features/ui/uiSlice'

const rootReducer = combineReducers({
  auth: authReducer,
  admin: adminReducer,
  menu: menuReducer,
  customers: customersReducer,
  offers: offersReducer,
  billing: billingReducer,
  loyalty: loyaltyReducer,
  messaging: messagingReducer,
  ui: uiReducer,
})

export const store = configureStore({
  reducer(state, action) {
    return rootReducer(loggedOut.match(action) ? undefined : state, action)
  },
})
