import { ECONOMY, ECONOMY_PHASE2 } from '../config/economy'
import { pickOne, type Rng } from './rng'

export type EggType = 'building' | 'golden'
export type Rank = 'D' | 'C' | 'B' | 'A' | 'S'
/** Percent for each rank */
export type RankOdds = Record<Rank, number>

export const RANKS: readonly Rank[] = ['D', 'C', 'B', 'A', 'S']
const GOOD_RANKS: readonly Rank[] = ['B', 'A', 'S']

// Eggs come from quest days and weekly goals only. Nothing in this file knows about coins.

export interface EggProgress {
  /** Eggs earned in total */
  eggs: number
  current: number
  needed: number
}

/** `count`: days with a quest in one building, or weekly goals passed, since the beginning. */
export function eggProgress(type: EggType, count: number): EggProgress {
  const needed = type === 'building' ? ECONOMY_PHASE2.daysPerBuildingEgg : ECONOMY_PHASE2.goalsPerGoldenEgg
  return { eggs: Math.floor(count / needed), current: count % needed, needed }
}

export const isPityReady = (missStreak: number): boolean => missStreak >= ECONOMY_PHASE2.pityEggs

/** 1 = the next egg is certain to be B or better. */
export const eggsUntilSure = (missStreak: number): number => Math.max(1, ECONOMY_PHASE2.pityEggs + 1 - missStreak)

/** The real chances for the next egg. With pity ready only B, A and S are left, in the same proportion. */
export function rankOdds(type: EggType, missStreak: number): RankOdds {
  const table = ECONOMY_PHASE2.eggOdds[type]
  if (!isPityReady(missStreak)) return { ...table }
  const total = GOOD_RANKS.reduce((sum, r) => sum + table[r], 0)
  return Object.fromEntries(RANKS.map(r => [r, GOOD_RANKS.includes(r) ? (table[r] / total) * 100 : 0])) as RankOdds
}

export function rollRank(type: EggType, missStreak: number, rng: Rng): Rank {
  const odds = rankOdds(type, missStreak)
  const possible = RANKS.filter(r => odds[r] > 0)
  let roll = rng() * 100
  for (const rank of possible) {
    roll -= odds[rank]
    if (roll < 0) return rank
  }
  return possible.at(-1)! // rounding
}

/** Eggs in a row without B or better, after opening one more. */
export const nextMissStreak = (missStreak: number, rank: Rank): number =>
  GOOD_RANKS.includes(rank) ? 0 : missStreak + 1

export interface HatchResult<T> {
  rank: Rank
  animal: T
  missStreak: number
}

/** Opens one egg. Every animal of the rank is equally likely. */
export function hatchEgg<T extends { rank: Rank }>(
  type: EggType, missStreak: number, animals: readonly T[], rng: Rng,
): HatchResult<T> {
  const rank = rollRank(type, missStreak, rng)
  return { rank, animal: pickOne(animals.filter(a => a.rank === rank), rng), missStreak: nextMissStreak(missStreak, rank) }
}

/** Coin multiplier of the animal that walks with the player. */
export const companionBonus = (rank: Rank): number =>
  rank === 'D' ? ECONOMY.catBonus : ECONOMY_PHASE2.companionBonus[rank]

/** Animals shown on the island: the companion first, then the highest ranks. */
export function walkingAnimals(owned: readonly { animal_id: string; rank: Rank }[], companionId: string): string[] {
  const others = owned
    .filter(a => a.animal_id !== companionId)
    .sort((a, b) => RANKS.indexOf(b.rank) - RANKS.indexOf(a.rank))
  return [companionId, ...others.map(a => a.animal_id)].slice(0, ECONOMY_PHASE2.maxWalkingAnimals)
}
