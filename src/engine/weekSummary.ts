import { weekDays } from './time'

export interface WeekQuest {
  game_day: string
  book_id?: string
  start_page?: number
  end_page?: number
}

export interface WeekTx {
  game_day: string
  amount: number
  reason: string
}

export interface WeekSummary {
  days: { gameDay: string; questCount: number; isToday: boolean; isFuture: boolean }[]
  questDays: number
  /** Distinct pages: a page that ends one quest and starts the next counts once */
  pages: number
  /** Coins earned from quests and weekly rewards, before any spending */
  coins: number
}

const EARNED = ['quest', 'weekly_reward', 'box_reward']

export function summarizeWeek(
  weekStart: string,
  today: string,
  quests: readonly WeekQuest[],
  wallet: readonly WeekTx[],
): WeekSummary {
  const dayList = weekDays(weekStart)
  const inWeek = (day: string) => dayList.includes(day)
  const weekQuests = quests.filter(q => inWeek(q.game_day))

  const pages = new Set<string>()
  for (const q of weekQuests) {
    if (q.start_page === undefined || q.end_page === undefined) continue
    for (let p = q.start_page; p <= q.end_page; p++) pages.add(`${q.book_id}:${p}`)
  }

  return {
    days: dayList.map(gameDay => ({
      gameDay,
      questCount: weekQuests.filter(q => q.game_day === gameDay).length,
      isToday: gameDay === today,
      isFuture: gameDay > today,
    })),
    questDays: new Set(weekQuests.map(q => q.game_day)).size,
    pages: pages.size,
    coins: wallet
      .filter(t => inWeek(t.game_day) && t.amount > 0 && EARNED.includes(t.reason))
      .reduce((sum, t) => sum + t.amount, 0),
  }
}
