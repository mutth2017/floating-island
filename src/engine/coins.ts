import { ECONOMY } from '../config/economy'
import type { QuestSize } from './types'

export interface CoinCalcInput {
  size: QuestSize
  /** 1 = first time today, 2 = second, 3+ = halving applies */
  repeatCountToday: number
  /** True when the area has gone untouched for 5+ game days */
  areaForgotten: boolean
  catActive: boolean
  /** Coins remaining before the daily cap; pass 0 when cap is already hit */
  capRemaining: number
}

export interface CoinCalcResult {
  /** Actual coins awarded after cap */
  coins: number
  /** Computed coins before cap */
  raw: number
  capExceeded: boolean
}

/**
 * Order per SPEC.md:
 * base → halve if 3rd+ → ×forgotten → ×cat → floor → cap
 */
export function calcCoins(input: CoinCalcInput): CoinCalcResult {
  let amount: number = ECONOMY.questCoins[input.size]

  if (input.repeatCountToday >= ECONOMY.halvingThreshold) {
    amount = amount / 2
  }

  if (input.areaForgotten) {
    amount = amount * ECONOMY.forgottenBonus
  }

  if (input.catActive) {
    amount = amount * ECONOMY.catBonus
  }

  const raw = Math.floor(amount)
  const safeRemaining = Math.max(0, input.capRemaining)
  const coins = Math.min(raw, safeRemaining)

  return { coins, raw, capExceeded: raw > safeRemaining }
}

/** Whether a new quest may be selected today (max 3 per game day). */
export function canSelectQuest(questsSelectedToday: number): boolean {
  return questsSelectedToday < ECONOMY.maxQuestsPerDay
}
