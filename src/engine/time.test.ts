import { describe, it, expect } from 'vitest'
import { getGameDay, getGameWeek, daysBetween, toLocalIso } from './time'

// new Date(year, monthIndex, day, hour, minute, second) — local time

describe('getGameDay', () => {
  it('04:00 or later → same calendar date', () => {
    expect(getGameDay(new Date(2026, 11, 20, 4, 0, 0))).toBe('2026-12-20')
    expect(getGameDay(new Date(2026, 11, 20, 10, 0, 0))).toBe('2026-12-20')
  })

  it('before 04:00 → previous calendar date (SPEC: 02:00 on day 20 = day 19)', () => {
    expect(getGameDay(new Date(2026, 11, 20, 2, 0, 0))).toBe('2026-12-19')
    expect(getGameDay(new Date(2026, 11, 20, 3, 59, 59))).toBe('2026-12-19')
  })

  it('midnight exactly → previous day', () => {
    expect(getGameDay(new Date(2026, 11, 20, 0, 0, 0))).toBe('2026-12-19')
  })

  it('handles month boundaries (Jan 1 at 02:00 → Dec 31 of previous year)', () => {
    expect(getGameDay(new Date(2027, 0, 1, 2, 0, 0))).toBe('2026-12-31')
  })
})

describe('getGameWeek', () => {
  it('Monday is start of its own week', () => {
    const { weekStart, weekEnd } = getGameWeek(new Date(2026, 11, 14, 10, 0, 0)) // Mon Dec 14
    expect(weekStart).toBe('2026-12-14')
    expect(weekEnd).toBe('2026-12-20')
  })

  it('Sunday is end of its own week', () => {
    const { weekStart, weekEnd } = getGameWeek(new Date(2026, 11, 20, 10, 0, 0)) // Sun Dec 20
    expect(weekStart).toBe('2026-12-14')
    expect(weekEnd).toBe('2026-12-20')
  })

  it('02:00 on Sunday uses Saturday game day (still same week Dec 14–20)', () => {
    // Sun Dec 20 02:00 → game day Sat Dec 19 → week Dec 14–20 (Sat is still in that week)
    const { weekStart, weekEnd } = getGameWeek(new Date(2026, 11, 20, 2, 0, 0))
    expect(weekStart).toBe('2026-12-14')
    expect(weekEnd).toBe('2026-12-20')
  })

  it('02:00 on Monday uses Sunday game day → previous week (the boundary that matters)', () => {
    // Mon Dec 21 02:00 → game day Sun Dec 20 → week Dec 14–20 (not Dec 21–27)
    const { weekStart, weekEnd } = getGameWeek(new Date(2026, 11, 21, 2, 0, 0))
    expect(weekStart).toBe('2026-12-14')
    expect(weekEnd).toBe('2026-12-20')
  })

  it('Wednesday is mid-week', () => {
    const { weekStart, weekEnd } = getGameWeek(new Date(2026, 11, 16, 10, 0, 0)) // Wed Dec 16
    expect(weekStart).toBe('2026-12-14')
    expect(weekEnd).toBe('2026-12-20')
  })
})

describe('daysBetween / toLocalIso', () => {
  it('counts calendar days across a year boundary', () => {
    expect(daysBetween('2026-12-30', '2027-01-02')).toBe(3)
    expect(daysBetween('2026-12-19', '2026-12-19')).toBe(0)
  })
  it('keeps local wall time and round-trips to the same instant', () => {
    const now = new Date(2026, 11, 19, 20, 10, 0)
    const iso = toLocalIso(now)
    expect(iso).toMatch(/^2026-12-19T20:10:00[+-]\d\d:\d\d$/)
    expect(new Date(iso).getTime()).toBe(now.getTime())
  })
})
