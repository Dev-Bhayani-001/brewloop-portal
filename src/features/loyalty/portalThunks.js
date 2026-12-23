import { createAsyncThunk } from '@reduxjs/toolkit'
import { portalApi } from '../../services/apiClient'

export const fetchPortalData = createAsyncThunk(
  'portal/fetchPortalData',
  async (_, { rejectWithValue }) => {
    try {
      const [wallet, bills] = await Promise.all([
        portalApi.getWallet(),
        portalApi.getBills(),
      ])
      // A missing café menu must not hide the other cards or receipts.
      const menus = await Promise.allSettled(
        wallet.map(({ business }) => portalApi.getCafeMenu(business.id)),
      )
      return { wallet, bills, menus: menus.filter((m) => m.status === 'fulfilled').map((m) => m.value) }
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)
