import { createContext } from 'react'

// One operator session only. The API still checks the digest, ownership and expiry.
export const ReceiptClaims = createContext(null)

export function receiptClaims() {
  const codes = new Map()
  return {
    remember(id, code) {
      if (!code) return
      clearTimeout(codes.get(id)?.timer)
      const timer = setTimeout(() => codes.delete(id), 15 * 60_000)
      codes.set(id, { code, timer })
    },
    read: id => codes.get(id)?.code,
    clear() {
      for (const entry of codes.values()) clearTimeout(entry.timer)
      codes.clear()
    },
  }
}
