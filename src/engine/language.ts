import { ECONOMY_PHASE2 } from '../config/economy'
import { daysBetween } from './time'

/** Days in a row up to `today`. A day not done yet does not break it; a missed day starts a new count. */
export function languageStreak(days: readonly string[], today: string): number {
  const ago = new Set(days.map(day => daysBetween(day, today)))
  let streak = 0
  for (let d = ago.has(0) ? 0 : 1; ago.has(d); d++) streak++
  return streak
}

/** The bonus quest is open on any day that makes the streak 3 or longer. */
export function isBonusUnlocked(days: readonly string[], today: string): boolean {
  return days.includes(today) && languageStreak(days, today) >= ECONOMY_PHASE2.englishStreakDays
}

/** 1 for the week Chinese was started, 2 for the next one, and so on. */
export function studyWeek(startWeek: string | null, weekStart: string): number {
  return startWeek === null ? 1 : Math.max(1, Math.floor(daysBetween(startWeek, weekStart) / 7) + 1)
}
