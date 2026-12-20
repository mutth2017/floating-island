import { ECONOMY } from '../config/economy'
import { calcCoins, type CoinCalcResult } from './coins'
import { daysBetween } from './time'
import type { QuestSize } from './types'

/** The minimum a past quest must expose for reward calculation. */
export interface QuestHistoryEntry {
  /** Missing on rows saved before quest_id existed; falls back to `${area}_${size}`. */
  quest_id?: string
  area: string
  size: QuestSize
  game_day: string
  coins: number
}

export interface QuestRewardInput {
  questId: string
  area: string
  size: QuestSize
  gameDay: string
  history: readonly QuestHistoryEntry[]
  catActive: boolean
  companionBonus?: number
}

export interface QuestReward extends CoinCalcResult {
  exp: number
  repeatCountToday: number
  areaForgotten: boolean
  capUsedBefore: number
  capUsedAfter: number
}

const questKey = (q: QuestHistoryEntry) => q.quest_id ?? `${q.area}_${q.size}`

/** EXP equals the base value of the quest size: never halved and never capped (DECISIONS D-07). */
export function questExp(size: QuestSize): number {
  return ECONOMY.questCoins[size]
}

export function totalExp(history: readonly Pick<QuestHistoryEntry, 'size'>[]): number {
  return history.reduce((sum, q) => sum + questExp(q.size), 0)
}

export function questCoinsOnDay(history: readonly QuestHistoryEntry[], gameDay: string): number {
  return history.filter(q => q.game_day === gameDay).reduce((sum, q) => sum + q.coins, 0)
}

/** True when the area was played before, and the last time was 5+ game days ago (D-01). */
export function isAreaForgotten(
  history: readonly QuestHistoryEntry[],
  area: string,
  gameDay: string,
): boolean {
  const days = history.filter(q => q.area === area).map(q => q.game_day)
  if (days.length === 0) return false
  const last = days.reduce((a, b) => (a > b ? a : b))
  return daysBetween(last, gameDay) >= ECONOMY.forgottenDays
}

/** Full reward for completing one quest now, given everything completed before it. */
export function assessQuestReward(input: QuestRewardInput): QuestReward {
  const { questId, area, size, gameDay, history, catActive, companionBonus } = input
  const repeatCountToday =
    history.filter(q => q.game_day === gameDay && questKey(q) === questId).length + 1
  const capUsedBefore = questCoinsOnDay(history, gameDay)
  const areaForgotten = isAreaForgotten(history, area, gameDay)
  const result = calcCoins({
    size,
    repeatCountToday,
    areaForgotten,
    catActive,
    companionBonus,
    capRemaining: ECONOMY.dailyCoinCap - capUsedBefore,
  })
  return {
    ...result,
    exp: questExp(size),
    repeatCountToday,
    areaForgotten,
    capUsedBefore,
    capUsedAfter: capUsedBefore + result.coins,
  }
}
