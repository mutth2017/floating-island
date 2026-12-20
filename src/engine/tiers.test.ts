import { describe, it, expect } from 'vitest'
import { BUILDING_IDS } from '../data/buildings'
import { areTiersValid, countTiers, defaultTiers } from './tiers'

describe('building tiers', () => {
  it('defaults fill hard 2 / medium 3 / easy 3 around the library, whatever its tier', () => {
    for (const library of ['hard', 'medium', 'easy'] as const) {
      const tiers = defaultTiers(BUILDING_IDS, { library })
      expect(tiers.library).toBe(library)
      expect(countTiers(tiers)).toEqual({ hard: 2, medium: 3, easy: 3 })
      expect(areTiersValid(tiers, BUILDING_IDS)).toBe(true)
    }
  })
  it('refuses a third hard building, a missing one and an unknown one', () => {
    const tiers = defaultTiers(BUILDING_IDS, {})
    const easy = BUILDING_IDS.find(id => tiers[id] === 'easy')!
    expect(areTiersValid({ ...tiers, [easy]: 'hard' }, BUILDING_IDS)).toBe(false)
    const { [easy]: _, ...seven } = tiers
    expect(areTiersValid(seven, BUILDING_IDS)).toBe(false)
    expect(areTiersValid({ ...seven, castle: 'easy' }, BUILDING_IDS)).toBe(false)
  })
})
