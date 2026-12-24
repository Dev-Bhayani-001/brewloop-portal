// Net receipts already include reward discounts. Only subtract additional costs.
export function estimateImpact(sales, share, margin, costs) {
  if ([share, margin, costs].some(x => String(x).trim() === '' || !Number.isFinite(Number(x)))) return null
  if (share < 0 || share > 100 || margin < 0 || margin > 100 || costs <= 0) return null
  const contribution = sales * (share / 100) * (margin / 100)
  const profit = contribution - costs
  return { profit, roi: profit / costs, breakEven: margin > 0 ? costs * 100 / margin : null }
}
