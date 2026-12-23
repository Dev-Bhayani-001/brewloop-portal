import { useEffect, useMemo } from 'react'
import { useDispatch, useSelector } from 'react-redux'

import { makeSelectCustomerLoyalty } from '../app/selectors'

import { fetchCustomerLoyalty } from '../features/loyalty/loyaltySlice'

/** Card, live offer progress and rewards for one customer (memoised per component). */
export function useCustomerLoyalty(customerId) {
  const dispatch = useDispatch()
  useEffect(() => {
    if (!customerId) return
    const request = dispatch(fetchCustomerLoyalty(customerId))
    return () => request.abort()
  }, [customerId, dispatch])

  const selectLoyalty = useMemo(() => makeSelectCustomerLoyalty(), [])
  return useSelector((state) => selectLoyalty(state, customerId))
}
