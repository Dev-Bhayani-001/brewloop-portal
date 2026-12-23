// Only advertise a free item when the active rule has no extra conditions.
export function posterReward(items, offers) {
  for (const offer of offers) {
    if (!offer.active || offer.validFrom || offer.validTo || offer.minBillValue || offer.rewardCap ||
        offer.scopeType !== 'item' || offer.ruleType !== 'item_count' || offer.rewardType !== 'free_item') continue
    const item = items.find(item => item.active && item.id === offer.scopeId)
    if (item) return { drink: item.name, goal: offer.threshold }
  }
  return null
}
