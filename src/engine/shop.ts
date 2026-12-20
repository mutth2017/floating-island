export interface PurchaseInput {
  price: number
  repeatable: boolean
  alreadyOwned: boolean
  walletBalance: number
}

export interface PurchaseCheck {
  canBuy: boolean
  alreadyOwned: boolean
  coinsMissing: number
}

export function checkPurchase(input: PurchaseInput): PurchaseCheck {
  const alreadyOwned = !input.repeatable && input.alreadyOwned
  const coinsMissing = alreadyOwned ? 0 : Math.max(0, input.price - input.walletBalance)
  return { canBuy: !alreadyOwned && coinsMissing === 0, alreadyOwned, coinsMissing }
}
