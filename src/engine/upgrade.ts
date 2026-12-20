import { ECONOMY } from '../config/economy'
import type { Difficulty } from './types'

export interface UpgradeInput {
  buildingId: string
  targetLevel: 2 | 3
  difficulty: Difficulty
  walletBalance: number
  /** Unique game days with ≥1 quest for this building */
  questDays: number
  /** Whether the level-3 quiz was passed (only checked for lv3) */
  quizPassed: boolean
  /** Total upgrades across all buildings this week */
  upgradesThisWeek: number
  /** Upgrades for this specific building this week */
  buildingUpgradesThisWeek: number
}

export type UpgradeFailReason =
  | 'insufficient_coins'
  | 'insufficient_quest_days'
  | 'quiz_required'
  | 'weekly_limit'
  | 'building_weekly_limit'

export interface UpgradeResult {
  canUpgrade: boolean
  reason?: UpgradeFailReason
  price: number
  questDaysRequired: number
}

export function checkUpgrade(input: UpgradeInput): UpgradeResult {
  const tier = ECONOMY.libraryUpgrade[input.difficulty]
  const req = input.targetLevel === 2 ? tier.lv2 : tier.lv3
  const info = { price: req.price, questDaysRequired: req.questDays }

  if (input.upgradesThisWeek >= ECONOMY.weeklyUpgradeLimit) {
    return { canUpgrade: false, reason: 'weekly_limit', ...info }
  }
  if (input.buildingUpgradesThisWeek >= ECONOMY.buildingWeeklyUpgradeLimit) {
    return { canUpgrade: false, reason: 'building_weekly_limit', ...info }
  }
  if (input.questDays < req.questDays) {
    return { canUpgrade: false, reason: 'insufficient_quest_days', ...info }
  }
  if (input.targetLevel === 3 && !input.quizPassed) {
    return { canUpgrade: false, reason: 'quiz_required', ...info }
  }
  if (input.walletBalance < req.price) {
    return { canUpgrade: false, reason: 'insufficient_coins', ...info }
  }

  return { canUpgrade: true, ...info }
}

export interface UpgradeNeeds {
  coinsMissing: number
  questDaysMissing: number
  quizMissing: boolean
  /** Already upgraded as much as this week allows */
  waitForNextWeek: boolean
}

/** Everything still missing at once, so the UI can show the full list instead of one reason. */
export function listUpgradeNeeds(input: UpgradeInput): UpgradeNeeds {
  const { price, questDaysRequired } = checkUpgrade(input)
  return {
    coinsMissing: Math.max(0, price - input.walletBalance),
    questDaysMissing: Math.max(0, questDaysRequired - input.questDays),
    quizMissing: input.targetLevel === 3 && !input.quizPassed,
    waitForNextWeek:
      input.upgradesThisWeek >= ECONOMY.weeklyUpgradeLimit ||
      input.buildingUpgradesThisWeek >= ECONOMY.buildingWeeklyUpgradeLimit,
  }
}
