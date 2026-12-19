import { ECONOMY } from '../config/economy'

/** Game day string "YYYY-MM-DD" for a given Date.
 *  Day rolls over at 04:00 local — so 2026-12-20T03:59 → "2026-12-19".
 */
export function getGameDay(now: Date): string {
  const shifted = new Date(now.getTime() - ECONOMY.dayBoundaryHour * 3_600_000)
  return fmtDate(shifted)
}

/** Monday–Sunday game week that contains the game day of `now`. */
export function getGameWeek(now: Date): { weekStart: string; weekEnd: string } {
  const gameDay = getGameDay(now)
  const [y, m, d] = gameDay.split('-').map(Number) as [number, number, number]
  const date = new Date(y, m - 1, d)
  const dow = date.getDay() // 0=Sun
  const daysFromMonday = dow === 0 ? 6 : dow - 1
  const monday = new Date(date)
  monday.setDate(date.getDate() - daysFromMonday)
  const sunday = new Date(monday)
  sunday.setDate(monday.getDate() + 6)
  return { weekStart: fmtDate(monday), weekEnd: fmtDate(sunday) }
}

function fmtDate(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}
