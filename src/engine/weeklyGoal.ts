import { ECONOMY } from '../config/economy'

export interface WeeklyGoalInput {
  /** Unique game days with ≥1 quest completed this week */
  questDaysThisWeek: number
  weeklyGoal: number
  alreadyClaimedThisWeek: boolean
}

export interface WeeklyGoalResult {
  goalReached: boolean
  /** True when reached and reward hasn't been claimed yet */
  canClaim: boolean
}

export function checkWeeklyGoal(input: WeeklyGoalInput): WeeklyGoalResult {
  const goalReached = input.questDaysThisWeek >= input.weeklyGoal
  return {
    goalReached,
    canClaim: goalReached && !input.alreadyClaimedThisWeek,
  }
}

export interface WeeklyBoxInput {
  ownedDecorationIds: string[]
  allDecorationIds: string[]
}

export type WeeklyBoxResult =
  | { type: 'decoration'; decorationId: string }
  | { type: 'coins'; coins: number }

/**
 * Determines the weekly reward box contents.
 * Pass a random integer as `randomIndex` for testability — the engine never calls Math.random().
 */
export function pickWeeklyBoxReward(
  input: WeeklyBoxInput,
  randomIndex: number,
): WeeklyBoxResult {
  const available = input.allDecorationIds.filter(
    id => !input.ownedDecorationIds.includes(id),
  )
  if (available.length === 0) {
    return { type: 'coins', coins: ECONOMY.weeklyRewardBoxCoins }
  }
  return { type: 'decoration', decorationId: available[randomIndex % available.length] }
}
