export const methods = { cash: 'Cash', upi: 'UPI', card: 'Card' }

export function parseAmount(text, signed = false) {
  if (!/^-?\d{1,8}(\.\d{1,2})?$/.test(text) || (!signed && text.startsWith('-'))) return null
  return Math.round(Number(text) * 100)
}

export function paymentParts(mode, split, total) {
  const parts = { cash: 0, upi: 0, card: 0 }
  if (!total) return parts
  if (Object.hasOwn(methods, mode)) parts[mode] = total
  else if (mode === 'split') {
    for (const key of Object.keys(methods)) {
      parts[key] = parseAmount(split[key] || '0')
      if (parts[key] === null) return null
    }
    if (Object.values(parts).reduce((n, x) => n + x, 0) !== total) return null
  } else return null
  return parts
}

export function refundValue(line, qty) {
  const share = n => Number((BigInt(line.paidPaise) * BigInt(n) + BigInt(Math.floor(line.quantity / 2))) / BigInt(line.quantity))
  return share(line.returned + qty) - share(line.returned)
}

export function refundable(bill) {
  const left = { ...bill.payments }
  for (const entry of bill.refunds) {
    for (const key of Object.keys(methods)) left[key] -= entry.payments[key]
  }
  return left
}
