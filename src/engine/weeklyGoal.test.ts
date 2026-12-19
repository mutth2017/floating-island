import { describe, it, expect } from 'vitest'
import { checkWeeklyGoal, pickWeeklyBoxReward } from './weeklyGoal'
import { DECORATION_IDS } from '../data/shopItems'

describe('checkWeeklyGoal', () => {
  it('ทำครบ x วัน (x=5 default) → canClaim=true', () => {
    const r = checkWeeklyGoal({ questDaysThisWeek: 5, weeklyGoal: 5, alreadyClaimedThisWeek: false })
    expect(r.goalReached).toBe(true)
    expect(r.canClaim).toBe(true)
  })

  it('ทำเกิน x วัน → ยังได้รางวัล', () => {
    const r = checkWeeklyGoal({ questDaysThisWeek: 7, weeklyGoal: 5, alreadyClaimedThisWeek: false })
    expect(r.canClaim).toBe(true)
  })

  it('ทำไม่ครบ → canClaim=false', () => {
    const r = checkWeeklyGoal({ questDaysThisWeek: 4, weeklyGoal: 5, alreadyClaimedThisWeek: false })
    expect(r.goalReached).toBe(false)
    expect(r.canClaim).toBe(false)
  })

  it('ครบแล้วแต่รับรางวัลไปแล้ว → canClaim=false (รับได้ครั้งเดียวต่อสัปดาห์)', () => {
    const r = checkWeeklyGoal({ questDaysThisWeek: 7, weeklyGoal: 5, alreadyClaimedThisWeek: true })
    expect(r.goalReached).toBe(true)
    expect(r.canClaim).toBe(false)
  })

  it('weeklyGoal=3 → ทำ 3 วันผ่าน', () => {
    expect(checkWeeklyGoal({ questDaysThisWeek: 3, weeklyGoal: 3, alreadyClaimedThisWeek: false }).canClaim).toBe(true)
  })

  it('weeklyGoal=7 → ทำ 6 วันไม่ผ่าน', () => {
    expect(checkWeeklyGoal({ questDaysThisWeek: 6, weeklyGoal: 7, alreadyClaimedThisWeek: false }).canClaim).toBe(false)
  })
})

describe('pickWeeklyBoxReward', () => {
  it('สุ่มของตกแต่งที่ยังไม่มี', () => {
    const r = pickWeeklyBoxReward(
      { ownedDecorationIds: ['bench'], allDecorationIds: DECORATION_IDS },
      0,
    )
    expect(r.type).toBe('decoration')
    if (r.type === 'decoration') {
      expect(r.decorationId).not.toBe('bench')
      expect(DECORATION_IDS).toContain(r.decorationId)
    }
  })

  it('มีครบแล้ว → ได้ 30 เหรียญแทน', () => {
    const r = pickWeeklyBoxReward(
      { ownedDecorationIds: DECORATION_IDS, allDecorationIds: DECORATION_IDS },
      0,
    )
    expect(r.type).toBe('coins')
    if (r.type === 'coins') {
      expect(r.coins).toBe(30)
    }
  })

  it('randomIndex modulo picks different items deterministically', () => {
    const all = ['bench', 'lamp', 'flower_tree']
    const owned: string[] = []
    const r0 = pickWeeklyBoxReward({ ownedDecorationIds: owned, allDecorationIds: all }, 0)
    const r1 = pickWeeklyBoxReward({ ownedDecorationIds: owned, allDecorationIds: all }, 1)
    expect(r0.type).toBe('decoration')
    expect(r1.type).toBe('decoration')
    if (r0.type === 'decoration' && r1.type === 'decoration') {
      expect(r0.decorationId).not.toBe(r1.decorationId)
    }
  })
})
