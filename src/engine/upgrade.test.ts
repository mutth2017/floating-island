import { describe, it, expect } from 'vitest'
import { checkUpgrade, listUpgradeNeeds } from './upgrade'

const base = {
  buildingId: 'library',
  targetLevel: 2 as const,
  difficulty: 'hard' as const,
  walletBalance: 300,
  questDays: 10,
  quizPassed: false,
  upgradesThisWeek: 0,
  buildingUpgradesThisWeek: 0,
}

describe('checkUpgrade — hard lv2 (price=150, questDays=6)', () => {
  it('allows upgrade when all conditions met', () => {
    const r = checkUpgrade({ ...base, questDays: 6, walletBalance: 150 })
    expect(r.canUpgrade).toBe(true)
    expect(r.price).toBe(150)
    expect(r.questDaysRequired).toBe(6)
  })

  it('blocks: questDays ไม่ถึง', () => {
    const r = checkUpgrade({ ...base, questDays: 5 })
    expect(r.canUpgrade).toBe(false)
    expect(r.reason).toBe('insufficient_quest_days')
  })

  it('blocks: เหรียญไม่พอ', () => {
    const r = checkUpgrade({ ...base, questDays: 6, walletBalance: 100 })
    expect(r.canUpgrade).toBe(false)
    expect(r.reason).toBe('insufficient_coins')
  })

  it('blocks: เกิน 2 ครั้ง/สัปดาห์ (weekly_limit)', () => {
    const r = checkUpgrade({ ...base, questDays: 6, upgradesThisWeek: 2 })
    expect(r.canUpgrade).toBe(false)
    expect(r.reason).toBe('weekly_limit')
  })

  it('blocks: อาคารเดิมอัปเกรดไปแล้วสัปดาห์นี้ (building_weekly_limit)', () => {
    const r = checkUpgrade({ ...base, questDays: 6, buildingUpgradesThisWeek: 1 })
    expect(r.canUpgrade).toBe(false)
    expect(r.reason).toBe('building_weekly_limit')
  })
})

describe('checkUpgrade — lv3', () => {
  const lv3base = { ...base, targetLevel: 3 as const, questDays: 20, walletBalance: 500 }

  it('blocks lv3 ถ้ายังไม่ผ่าน quiz', () => {
    const r = checkUpgrade({ ...lv3base, difficulty: 'hard', questDays: 15, walletBalance: 400, quizPassed: false })
    expect(r.canUpgrade).toBe(false)
    expect(r.reason).toBe('quiz_required')
  })

  it('allows lv3 เมื่อ quiz ผ่านและครบเงื่อนไข (hard: questDays=15, price=400)', () => {
    const r = checkUpgrade({ ...lv3base, difficulty: 'hard', questDays: 15, walletBalance: 400, quizPassed: true })
    expect(r.canUpgrade).toBe(true)
    expect(r.price).toBe(400)
  })
})

describe('checkUpgrade — ระดับความยาก', () => {
  it('medium lv2: price=200, questDays=8', () => {
    const r = checkUpgrade({ ...base, difficulty: 'medium', questDays: 8, walletBalance: 200 })
    expect(r.canUpgrade).toBe(true)
    expect(r.price).toBe(200)
    expect(r.questDaysRequired).toBe(8)
  })

  it('easy lv2: price=250, questDays=10', () => {
    const r = checkUpgrade({ ...base, difficulty: 'easy', questDays: 10, walletBalance: 250 })
    expect(r.canUpgrade).toBe(true)
    expect(r.price).toBe(250)
    expect(r.questDaysRequired).toBe(10)
  })

  it('easy lv3: price=600, questDays=25', () => {
    const r = checkUpgrade({
      ...base,
      difficulty: 'easy',
      targetLevel: 3,
      questDays: 25,
      walletBalance: 600,
      quizPassed: true,
    })
    expect(r.canUpgrade).toBe(true)
    expect(r.price).toBe(600)
  })
})

describe('listUpgradeNeeds', () => {
  it('lists every missing condition together', () => {
    expect(listUpgradeNeeds({ ...base, targetLevel: 3, walletBalance: 360, questDays: 13 })).toEqual({
      coinsMissing: 40, questDaysMissing: 2, quizMissing: true, waitForNextWeek: false,
    })
  })
  it('is empty exactly when checkUpgrade allows it', () => {
    const input = { ...base, questDays: 6, walletBalance: 150 }
    expect(checkUpgrade(input).canUpgrade).toBe(true)
    expect(listUpgradeNeeds(input)).toEqual({
      coinsMissing: 0, questDaysMissing: 0, quizMissing: false, waitForNextWeek: false,
    })
  })
  it('flags the weekly limit', () => {
    expect(listUpgradeNeeds({ ...base, buildingUpgradesThisWeek: 1 }).waitForNextWeek).toBe(true)
    expect(listUpgradeNeeds({ ...base, upgradesThisWeek: 2 }).waitForNextWeek).toBe(true)
  })
})
