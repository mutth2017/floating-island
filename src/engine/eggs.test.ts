import { describe, it, expect } from 'vitest'
import { ECONOMY, ECONOMY_PHASE2 } from '../config/economy'
import { ANIMALS } from '../data/animals'
import { calcCoins } from './coins'
import {
  companionBonus, eggProgress, hatchEgg, rankOdds, RANKS, rollRank, walkingAnimals, type EggType, type Rank,
} from './eggs'
import { seededRng } from './rng'

const TYPES: EggType[] = ['building', 'golden']

/** Share of each rank in percent */
const shares = (ranks: Rank[]) =>
  Object.fromEntries(RANKS.map(r => [r, (ranks.filter(x => x === r).length / ranks.length) * 100])) as Record<Rank, number>

describe('earning eggs', () => {
  it('one building egg per 10 days, one golden egg per 4 weekly goals, then counting starts again', () => {
    expect(eggProgress('building', 9)).toEqual({ eggs: 0, current: 9, needed: 10 })
    expect(eggProgress('building', 10)).toEqual({ eggs: 1, current: 0, needed: 10 })
    expect(eggProgress('building', 27)).toEqual({ eggs: 2, current: 7, needed: 10 })
    expect([3, 4, 7, 8].map(n => eggProgress('golden', n).eggs)).toEqual([0, 1, 1, 2])
  })
})

describe('odds', () => {
  it('each row adds up to 100, with golden S at 5', () => {
    for (const type of TYPES) expect(RANKS.reduce((sum, r) => sum + rankOdds(type, 0)[r], 0)).toBe(100)
    expect(rankOdds('golden', 0).S).toBe(5)
  })

  it.each(TYPES)('100,000 %s eggs without pity stay within 0.5 points of the table', type => {
    const rng = seededRng(2026)
    const got = shares(Array.from({ length: 100_000 }, () => rollRank(type, 0, rng)))
    for (const r of RANKS) expect(Math.abs(got[r] - ECONOMY_PHASE2.eggOdds[type][r]), `${type} ${r} ${got[r]}`).toBeLessThan(0.5)
  })
})

describe('pity', () => {
  it('after 10 eggs below B the 11th is always B or better, in the table proportion', () => {
    for (const type of TYPES) {
      const rng = seededRng(7)
      const ranks = Array.from({ length: 20_000 }, () => rollRank(type, 10, rng))
      expect(ranks.every(r => r === 'B' || r === 'A' || r === 'S')).toBe(true)
      const odds = rankOdds(type, 10)
      expect(odds.D + odds.C).toBe(0)
      expect(odds.B + odds.A + odds.S).toBeCloseTo(100)
      const got = shares(ranks)
      for (const r of RANKS) expect(Math.abs(got[r] - odds[r])).toBeLessThan(1.5)
    }
    expect(rankOdds('building', 10).B).toBeCloseTo(60)
    expect(rankOdds('building', 9)).toEqual(rankOdds('building', 0))
  })

  it('the worst luck gives 10 bad eggs, then a good one, and the count starts again', () => {
    let missStreak = 0
    const ranks: Rank[] = []
    for (let i = 0; i < 22; i++) {
      const result = hatchEgg(i % 2 ? 'golden' : 'building', missStreak, ANIMALS, () => 0) // both types share the count
      missStreak = result.missStreak
      ranks.push(result.rank)
    }
    expect(ranks).toEqual([...Array(10).fill('D'), 'B', ...Array(10).fill('D'), 'B'])
  })

  it('in real play never more than 10 in a row below B', () => {
    const rng = seededRng(5)
    let missStreak = 0
    for (let i = 0; i < 50_000; i++) {
      missStreak = hatchEgg('building', missStreak, ANIMALS, rng).missStreak
      expect(missStreak).toBeLessThanOrEqual(10)
    }
  })
})

describe('hatching', () => {
  it('picks evenly among the animals of the rank, and the same seed gives the same result', () => {
    const run = (seed: number) => {
      const rng = seededRng(seed)
      return Array.from({ length: 5000 }, () => hatchEgg('golden', 0, ANIMALS, rng))
    }
    const results = run(3)
    expect(run(3)).toEqual(results)
    expect(results.every(r => r.animal.rank === r.rank)).toBe(true)
    const d = results.filter(r => r.rank === 'D')
    const cats = d.filter(r => r.animal.id === 'orange_cat').length / d.length
    expect(Math.abs(cats - 0.5)).toBeLessThan(0.05)
  })
  it('survives the highest possible roll', () => {
    expect(hatchEgg('building', 0, ANIMALS, () => 1 - 2 ** -32).rank).toBe('S')
    expect(hatchEgg('building', 10, ANIMALS, () => 1 - 2 ** -32).rank).toBe('S')
  })
})

describe('companion', () => {
  it('D keeps the cat bonus, higher ranks give a little more', () => {
    expect(RANKS.map(companionBonus)).toEqual([1.05, 1.06, 1.07, 1.08, 1.1])
  })

  it('coins are exact for every size, repeat, +20% and animal', () => {
    const percent = { D: 105, C: 106, B: 107, A: 108, S: 110 }
    for (const [size, base] of Object.entries(ECONOMY.questCoins)) {
      for (const half of [1, 2]) for (const forgotten of [false, true]) for (const r of RANKS) {
        const exact = Math.floor((base * (forgotten ? 120 : 100) * percent[r]) / (half * 10_000))
        const { coins } = calcCoins({
          size: size as keyof typeof ECONOMY.questCoins, repeatCountToday: half === 2 ? 3 : 1,
          areaForgotten: forgotten, catActive: true, companionBonus: companionBonus(r), capRemaining: 150,
        })
        expect(coins, `${size} /${half} ${forgotten} ${r}`).toBe(exact)
      }
    }
  })

  it('the daily cap still holds', () => {
    expect(calcCoins({ size: 'big', repeatCountToday: 1, areaForgotten: true, catActive: true, companionBonus: 1.1, capRemaining: 20 }).coins).toBe(20)
  })

  it('at most 6 animals walk, the companion always among them', () => {
    const owned = ANIMALS.map(a => ({ animal_id: a.id, rank: a.rank }))
    const walking = walkingAnimals(owned, 'orange_cat')
    expect(walking).toHaveLength(6)
    expect(walking[0]).toBe('orange_cat')
    expect(walking).toContain('baby_phoenix')
    expect(new Set(walking).size).toBe(6)
  })
})
