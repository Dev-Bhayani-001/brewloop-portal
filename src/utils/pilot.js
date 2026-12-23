// Amounts are whole rupees. Keep contribution in paise until display.
export function pilot({ ticket, margin, visits, rewards, fee }) {
  const contribution = ticket * margin
  const cost = (rewards + fee) * 100
  return {
    breakEven: Math.ceil(cost / contribution),
    net: (visits * contribution - cost) / 100,
    gross: visits * ticket,
  }
}
