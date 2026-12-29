// The API creates an active reward when goal is present. Never send hidden form values.
export function starterMenu({ drink, price, goal }, addDrink, addOffer) {
  if (!addDrink) return {}
  return { drink: drink.trim(), price: Number(price), ...(addOffer ? { goal } : {}) }
}
