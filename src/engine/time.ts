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

/** Whole days from game day `a` to game day `b` (DST-safe: compares calendar dates in UTC). */
export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000)
}

/** Local time with offset, e.g. "2026-12-19T20:10:00+07:00" (SPEC `done_at` format). */
export function toLocalIso(now: Date): string {
  const p = (n: number) => String(n).padStart(2, '0')
  const offset = -now.getTimezoneOffset()
  const abs = Math.abs(offset)
  return (
    `${fmtDate(now)}T${p(now.getHours())}:${p(now.getMinutes())}:${p(now.getSeconds())}` +
    `${offset >= 0 ? '+' : '-'}${p(Math.floor(abs / 60))}:${p(abs % 60)}`
  )
}

/** The 7 game days of a week, Monday first. */
export function weekDays(weekStart: string): string[] {
  const [y, m, d] = weekStart.split('-').map(Number) as [number, number, number]
  return Array.from({ length: 7 }, (_, i) => fmtDate(new Date(y, m - 1, d + i)))
}
