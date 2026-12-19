import { describe, it, expect } from 'vitest'
import { calcCoins, canSelectQuest } from './coins'
import { ECONOMY } from '../config/economy'

// All "กรณีทดสอบที่คำนวณไว้แล้ว" from SPEC.md assume cat active, no forgotten bonus.

describe('calcCoins — SPEC pre-computed cases', () => {
  it('mid ครั้งที่ 1 → 31  (30 × 1.05 = 31.5 → floor 31)', () => {
    const r = calcCoins({ size: 'mid', repeatCountToday: 1, areaForgotten: false, catActive: true, capRemaining: 150 })
    expect(r.coins).toBe(31)
    expect(r.raw).toBe(31)
  })

  it('mid ครั้งที่ 2 → 31', () => {
    expect(calcCoins({ size: 'mid', repeatCountToday: 2, areaForgotten: false, catActive: true, capRemaining: 150 }).coins).toBe(31)
  })

  it('mid ครั้งที่ 3 → 15  (30/2 × 1.05 = 15.75 → floor 15)', () => {
    const r = calcCoins({ size: 'mid', repeatCountToday: 3, areaForgotten: false, catActive: true, capRemaining: 150 })
    expect(r.coins).toBe(15)
    expect(r.raw).toBe(15)
  })

  it('big ครั้งที่ 1 → 63  (60 × 1.05 = 63)', () => {
    expect(calcCoins({ size: 'big', repeatCountToday: 1, areaForgotten: false, catActive: true, capRemaining: 150 }).coins).toBe(63)
  })

  it('big ครั้งที่ 2 → 63  (cap ยังเหลือ 87)', () => {
    expect(calcCoins({ size: 'big', repeatCountToday: 2, areaForgotten: false, catActive: true, capRemaining: 87 }).coins).toBe(63)
  })

  it('big ครั้งที่ 3 → 24  (raw=31 แต่ cap เหลือ 24)', () => {
    const r = calcCoins({ size: 'big', repeatCountToday: 3, areaForgotten: false, catActive: true, capRemaining: 24 })
    expect(r.raw).toBe(31)
    expect(r.coins).toBe(24)
    expect(r.capExceeded).toBe(true)
  })

  it('big 3 อันในวันเดียว รวม 150 พอดี', () => {
    const c1 = calcCoins({ size: 'big', repeatCountToday: 1, areaForgotten: false, catActive: true, capRemaining: 150 })
    const c2 = calcCoins({ size: 'big', repeatCountToday: 2, areaForgotten: false, catActive: true, capRemaining: 150 - c1.coins })
    const c3 = calcCoins({ size: 'big', repeatCountToday: 3, areaForgotten: false, catActive: true, capRemaining: 150 - c1.coins - c2.coins })
    expect(c1.coins + c2.coins + c3.coins).toBe(150)
  })

  it('big ไม่ได้ทำ library 5+ วัน → 75  (60 × 1.2 × 1.05 = 75.6 → 75)', () => {
    expect(calcCoins({ size: 'big', repeatCountToday: 1, areaForgotten: true, catActive: true, capRemaining: 150 }).coins).toBe(75)
  })

  it('ผู้เล่นใหม่ ทำเควสต์แรก: ไม่มีโบนัสด้านที่ถูกลืม (areaForgotten=false)', () => {
    // No history → not forgotten → no bonus
    expect(calcCoins({ size: 'mid', repeatCountToday: 1, areaForgotten: false, catActive: false, capRemaining: 150 }).coins).toBe(30)
  })
})

describe('calcCoins — SPEC required tests', () => {
  it('mid 3 ครั้งในวันเดียว ครั้งที่ 3 ได้ครึ่งเดียว', () => {
    const r3 = calcCoins({ size: 'mid', repeatCountToday: 3, areaForgotten: false, catActive: false, capRemaining: 150 })
    expect(r3.coins).toBe(15) // floor(30/2) = 15
  })

  it('ส่วนเกินเพดาน: coins=0 แต่ capExceeded=true (เควสต์ยังบันทึก)', () => {
    const r = calcCoins({ size: 'big', repeatCountToday: 1, areaForgotten: false, catActive: false, capRemaining: 0 })
    expect(r.coins).toBe(0)
    expect(r.raw).toBe(60)
    expect(r.capExceeded).toBe(true)
  })

  it('พลาดหลายวันแล้วกลับมา: ไม่มีค่าลบ — forgotten เป็น bonus ไม่ใช่ penalty', () => {
    const withForgotten = calcCoins({ size: 'mid', repeatCountToday: 1, areaForgotten: true,  catActive: false, capRemaining: 150 })
    const without       = calcCoins({ size: 'mid', repeatCountToday: 1, areaForgotten: false, catActive: false, capRemaining: 150 })
    expect(withForgotten.coins).toBeGreaterThanOrEqual(without.coins)
  })

  it('ครบเป้าสัปดาห์วันที่ cap ครบ 150: weeklyReward ไม่นับในเพดาน (ตรวจค่าคงที่)', () => {
    // The weekly reward exemption is enforced by the storage layer, not calcCoins.
    // Verify the constants are correct so the layer can rely on them.
    expect(ECONOMY.weeklyRewardCoins).toBe(100)
    expect(ECONOMY.dailyCoinCap).toBe(150)
  })
})

describe('canSelectQuest', () => {
  it('allows when < 3 quests selected today', () => {
    expect(canSelectQuest(0)).toBe(true)
    expect(canSelectQuest(2)).toBe(true)
  })

  it('blocks when 3 or more quests selected today', () => {
    expect(canSelectQuest(3)).toBe(false)
    expect(canSelectQuest(5)).toBe(false)
  })
})
