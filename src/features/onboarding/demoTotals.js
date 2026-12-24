export function demoTotals(step, price) {
  // Claiming a card and redeeming a free drink both leave paid sales unchanged.
  const paid = [0, 1, 1, 2, 3, 3][step]
  return {
    paid,
    net: paid * price,
    returning: Math.max(0, paid - 1) * price,
    discount: step === 5 ? price : 0,
  }
}
