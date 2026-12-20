import { describe, it, expect } from 'vitest'
import { assessQuestReward, isAreaForgotten, totalExp, type QuestHistoryEntry } from './questReward'
import type { QuestSize } from './types'

const DAY = '2026-12-19'

/** Plays a list of sizes in one day and returns every reward. */
function play(sizes: QuestSize[], history: QuestHistoryEntry[] = []) {
  const rows = [...history]
  return sizes.map(size => {
    const reward = assessQuestReward({
      questId: `library_${size}`, area: 'library', size, gameDay: DAY, history: rows, catActive: true,
    })
    rows.push({ quest_id: `library_${size}`, area: 'library', size, game_day: DAY, coins: reward.coins })
    return reward
  })
}

describe('assessQuestReward — SPEC table', () => {
  it('mid x3 → 31, 31, 15', () => {
    expect(play(['mid', 'mid', 'mid']).map(r => r.coins)).toEqual([31, 31, 15])
  })

  it('big x3 → 63, 63, 24 and full EXP even past the cap', () => {
    const r = play(['big', 'big', 'big'])
    expect(r.map(x => x.coins)).toEqual([63, 63, 24])
    expect(r.map(x => x.exp)).toEqual([60, 60, 60])
    expect(r[2]).toMatchObject({ capExceeded: true, capUsedBefore: 126, capUsedAfter: 150 })
  })

  it('big after 5+ days away → 75', () => {
    const old = { quest_id: 'library_big', area: 'library', size: 'big' as const, game_day: '2026-12-14', coins: 63 }
    expect(play(['big', 'big'], [old]).map(r => r.coins)).toEqual([75, 63]) // bonus only on return
  })

  it('first quest ever → no forgotten bonus', () => {
    expect(play(['big'])[0]).toMatchObject({ coins: 63, areaForgotten: false })
  })

  it('cap already full → 0 coins but EXP still given', () => {
    const full = { quest_id: 'x', area: 'library', size: 'big' as const, game_day: DAY, coins: 150 }
    expect(play(['tiny'], [full])[0]).toMatchObject({ coins: 0, exp: 5, capUsedAfter: 150 })
  })

  it('repeats count only the same quest on the same day, including rows without quest_id', () => {
    const rows: QuestHistoryEntry[] = [
      { area: 'library', size: 'mid', game_day: DAY, coins: 31 },
      { area: 'library', size: 'mid', game_day: DAY, coins: 31 },
      { area: 'library', size: 'mid', game_day: '2026-12-18', coins: 31 },
    ]
    expect(play(['mid'], rows)[0].repeatCountToday).toBe(3)
    expect(play(['small'], rows)[0].repeatCountToday).toBe(1)
  })
})

describe('isAreaForgotten', () => {
  const at = (game_day: string) => [{ area: 'library', size: 'tiny' as const, game_day, coins: 5 }]
  it('4 days ago → false, 5 days ago → true, across a month boundary', () => {
    expect(isAreaForgotten(at('2026-11-28'), 'library', '2026-12-02')).toBe(false)
    expect(isAreaForgotten(at('2026-11-27'), 'library', '2026-12-02')).toBe(true)
  })
})

it('totalExp sums base values', () => {
  expect(totalExp([{ size: 'tiny' }, { size: 'big' }])).toBe(65)
})
