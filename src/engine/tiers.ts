import { ECONOMY_PHASE2 } from '../config/economy'
import type { Difficulty } from './types'

export type Tiers = Record<string, Difficulty>

const ORDER: Difficulty[] = ['hard', 'medium', 'easy']

export function countTiers(tiers: Tiers): Record<Difficulty, number> {
  const counts = { hard: 0, medium: 0, easy: 0 }
  for (const tier of Object.values(tiers)) counts[tier]++
  return counts
}

/** Every building needs a tier, and each tier must be filled exactly (hard 2, medium 3, easy 3). */
export function areTiersValid(tiers: Tiers, buildingIds: readonly string[]): boolean {
  if (Object.keys(tiers).length !== buildingIds.length || buildingIds.some(id => !tiers[id])) return false
  const counts = countTiers(tiers)
  return ORDER.every(tier => counts[tier] === ECONOMY_PHASE2.tierQuota[tier])
}

/** Keeps the tiers already chosen and spreads the other buildings over the places left. */
export function defaultTiers(buildingIds: readonly string[], chosen: Tiers): Tiers {
  const tiers: Tiers = { ...chosen }
  for (const id of buildingIds) {
    if (tiers[id]) continue
    const counts = countTiers(tiers)
    tiers[id] = ORDER.find(tier => counts[tier] < ECONOMY_PHASE2.tierQuota[tier]) ?? 'easy'
  }
  return tiers
}
