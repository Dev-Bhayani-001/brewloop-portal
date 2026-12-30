import { fetchCustomers } from '../customers/customersSlice'
import { createAsyncThunk } from '@reduxjs/toolkit'
import { billingApi } from '../../services/apiClient'
import { fetchCustomerLoyalty } from '../loyalty/loyaltySlice'
import { billAdded, billVoided } from './billingSlice'

export const recordBill = createAsyncThunk(
  'billing/recordBill',
  async ({ customerId, lines, rewardId, checkoutId, expectedTotal, payments }, { dispatch }) => {
    const result = await billingApi.recordBill({
      checkoutId,
      expectedTotal,
      payments,
      customerId,
      lines: lines.map(({ itemId, quantity }) => ({ itemId, quantity })),
      rewardId,
    })
    if (!result?.bill?.id || result.bill.status !== 'active') {
      throw new Error('Checkout was not confirmed')
    }
    dispatch(billAdded(result.bill))
    if (customerId) dispatch(fetchCustomers())
    return {
      bill: result.bill,
      receiptClaim: result.receiptClaim,
      newRewards: result.newRewards || [],
      smsDelivered: result.smsDelivered === true,
    }
  },
)

export const voidBill = createAsyncThunk(
  'billing/voidBill',
  async ({ billId, reason, prepared }, { getState, dispatch }) => {
    const result = await billingApi.voidBill(billId, reason, prepared)
    if (result?.bill?.id !== billId || result.bill.status !== 'void') {
      throw new Error('Void was not confirmed')
    }
    dispatch(billVoided({ billId, reason, prepared, userId: getState().auth.session?.userId }))
    if (result.bill.customerId) {
      dispatch(fetchCustomers())
      dispatch(fetchCustomerLoyalty(result.bill.customerId))
    }
    return result
  },
)
