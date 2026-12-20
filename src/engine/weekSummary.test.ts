import { describe, it, expect } from 'vitest'
import { summarizeWeek } from './weekSummary'

const quest = (game_day: string, start_page: number, end_page: number, book_id = 'a') =>
  ({ game_day, start_page, end_page, book_id })

describe('summarizeWeek', () => {
  const s = summarizeWeek('2026-12-28', '2026-12-31', [
    quest('2026-12-27', 1, 100),            // previous week
    quest('2026-12-28', 1, 20),
    quest('2026-12-28', 20, 40),            // page 20 again
    quest('2026-12-31', 1, 10, 'b'),
  ], [
    { game_day: '2026-12-28', amount: 100, reason: 'initial' },
    { game_day: '2026-12-28', amount: 31, reason: 'quest' },
    { game_day: '2026-12-31', amount: 100, reason: 'weekly_reward' },
    { game_day: '2026-12-31', amount: -40, reason: 'shop_purchase' },
    { game_day: '2026-12-27', amount: 63, reason: 'quest' },
  ])

  it('lists Monday to Sunday across a year boundary', () => {
    expect(s.days.map(d => d.gameDay)).toEqual([
      '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03',
    ])
    expect(s.days.map(d => d.questCount)).toEqual([2, 0, 0, 1, 0, 0, 0])
    expect(s.days.map(d => d.isFuture)).toEqual([false, false, false, false, true, true, true])
    expect(s.days[3]!.isToday).toBe(true)
  })

  it('counts days, distinct pages and earned coins of this week only', () => {
    expect(s).toMatchObject({ questDays: 2, pages: 50, coins: 131 })
  })
})
