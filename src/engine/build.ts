import { ECONOMY_PHASE2 } from '../config/economy'

export interface BuildInput {
  alreadyBuilt: boolean
  /** Buildings received for free so far, the library included */
  freeUsed: number
  walletBalance: number
}

export interface BuildQuote {
  price: number
  freeLeft: number
  coinsMissing: number
  canBuild: boolean
}

/** The first 3 buildings are free, later ones have a fixed price. */
export function quoteBuild({ alreadyBuilt, freeUsed, walletBalance }: BuildInput): BuildQuote {
  const freeLeft = Math.max(0, ECONOMY_PHASE2.freeBuildings - freeUsed)
  const price = freeLeft > 0 ? 0 : ECONOMY_PHASE2.buildPrice
  const coinsMissing = Math.max(0, price - walletBalance)
  return { price, freeLeft, coinsMissing, canBuild: !alreadyBuilt && coinsMissing === 0 }
}
