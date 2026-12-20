import 'fake-indexeddb/auto'
import { describe, it, expect } from 'vitest'
import { createRepo } from '../storage/repo'
import { Game, upgradePlan, type GameErrorCode } from './game'

let seq = 0
const at = (day: number, hour = 10) => new Date(2026, 11, day, hour, 0, 0)

async function setup(totalPages = 900) {
  const repo = await createRepo(`game-${++seq}`)
  const game = new Game(repo)
  await game.load(at(14))
  await game.saveBook({ title: 'Atomic Habits', totalPages, lastReadPage: 0 })
  const bookId = (await game.load(at(14))).books[0]!.id
  return { repo, game, bookId }
}

type Setup = Awaited<ReturnType<typeof setup>>

/** Picks and submits one valid quest. */
async function read({ game, bookId }: Setup, size: 'tiny' | 'small' | 'mid' | 'big', now: Date) {
  const questId = `library_${size}`
  await game.pickQuest(questId, now)
  const s = await game.load(now)
  const startPage = Math.max(1, s.books[0]!.lastReadPage)
  const pages = { tiny: 2, small: 10, mid: 20, big: 30 }[size]
  return game.submitQuest({
    pickId: s.picks.at(-1)!.id, questId, bookId, startPage, endPage: startPage + pages - 1,
    photo: 'data:image/jpeg;base64,AA==', summary: ['ก', 'ข', 'ค'],
  }, now)
}

const fails = (p: Promise<unknown>, code: GameErrorCode) => expect(p).rejects.toMatchObject({ code })

describe('quests', () => {
  it('submitting saves quest, coins, book page, quest day, photo and pick together', async () => {
    const s = await setup()
    const r = await read(s, 'mid', at(19))
    expect(r.reward.coins).toBe(31)
    const st = await s.game.load(at(19))
    expect(st.balance).toBe(131)
    expect(st.exp).toBe(30)
    expect(st.books[0]!.lastReadPage).toBe(20)
    expect(st.library.questDays).toEqual(['2026-12-19'])
    expect(st.quests[0]).toMatchObject({ id: 'q_20261219_01', evidence_value: 'หน้า 1 ถึง 20', coins: 31, evidence_type: 'photo' })
    expect(st.picks[0]!.doneQuestRowId).toBe('q_20261219_01')
    expect(await s.repo.getPhotos('mut')).toHaveLength(1)
  })

  it('big x3 stops at 150 coins but keeps every quest and all EXP', async () => {
    const s = await setup()
    for (let i = 0; i < 3; i++) await read(s, 'big', at(19))
    const st = await s.game.load(at(19))
    expect(st.questCoinsToday).toBe(150)
    expect(st.balance).toBe(250)
    expect(st.quests).toHaveLength(3)
    expect(st.exp).toBe(180)
  })

  it('allows at most 3 picks a day, resets at 04:00', async () => {
    const { game } = await setup()
    for (let i = 0; i < 3; i++) await game.pickQuest('library_tiny', at(19))
    await fails(game.pickQuest('library_tiny', new Date(2026, 11, 20, 3, 59)), 'picks_full')
    await game.pickQuest('library_tiny', at(20, 4))
    expect((await game.load(at(20, 4))).picks).toHaveLength(1)
  })

  it('an unfinished pick can be removed, a finished one cannot', async () => {
    const s = await setup()
    await read(s, 'tiny', at(19))
    await s.game.pickQuest('library_big', at(19))
    for (const p of (await s.game.load(at(19))).picks) await s.game.unpickQuest(p.id, at(19))
    expect((await s.game.load(at(19))).picks).toHaveLength(1)
  })

  it('a double tap pays only once', async () => {
    const { game, bookId } = await setup()
    await game.pickQuest('library_small', at(19))
    const pickId = (await game.load(at(19))).picks[0]!.id
    const input = { pickId, questId: 'library_small', bookId, startPage: 1, endPage: 10, photo: null, summary: [] }
    const results = await Promise.allSettled([game.submitQuest(input, at(19)), game.submitQuest(input, at(19))])
    expect(results.map(r => r.status)).toEqual(['fulfilled', 'rejected'])
    expect((await game.load(at(19))).balance).toBe(110)
  })

  it('a form opened before 04:00 can still be sent after it', async () => {
    const { game, bookId } = await setup()
    await game.pickQuest('library_small', at(20, 3))
    const pickId = (await game.load(at(20, 3))).picks[0]!.id
    await game.submitQuest({ pickId, questId: 'library_small', bookId, startPage: 1, endPage: 10, photo: null, summary: [] }, at(20, 4))
    const st = await game.load(at(20, 4))
    expect(st.quests[0]!.game_day).toBe('2026-12-20')
    expect(st.picks[0]!.doneQuestRowId).not.toBeNull()
  })

  it('rejects bad evidence and changes nothing', async () => {
    const s = await setup()
    const { game, bookId } = s
    await read(s, 'big', at(19)) // now at page 30
    await game.pickQuest('library_mid', at(19))
    await game.pickQuest('library_big', at(19))
    const picks = (await game.load(at(19))).picks
    const mid = { pickId: picks[1]!.id, questId: 'library_mid', bookId, startPage: 30, endPage: 60, photo: 'x', summary: [] }
    const before = await game.load(at(19))
    await fails(game.submitQuest({ ...mid, startPage: 10 }, at(19)), 'page_backward')
    await fails(game.submitQuest({ ...mid, endPage: 35 }, at(19)), 'insufficient_pages')
    await fails(game.submitQuest({ ...mid, endPage: 901 }, at(19)), 'exceeds_book')
    await fails(game.submitQuest({ ...mid, endPage: NaN }, at(19)), 'invalid_number')
    await fails(game.submitQuest({ ...mid, photo: null }, at(19)), 'photo_missing')
    await fails(game.submitQuest({ ...mid, bookId: 'nope' }, at(19)), 'book_missing')
    await fails(game.submitQuest({ ...mid, pickId: picks[2]!.id, questId: 'library_big', summary: ['ก'] }, at(19)), 'summary_missing')
    expect(await game.load(at(19))).toEqual(before)
  })
})

describe('shop', () => {
  it('treats can be bought again; a decoration only once', async () => {
    const { game } = await setup()
    await game.buyItem('cat_treat', at(19))
    await game.buyItem('cat_treat', at(19))
    await game.buyItem('bench', at(19))
    const st = await game.load(at(19))
    expect(st.balance).toBe(40)
    expect(st.ownedItemIds).toEqual(['bench'])
    await fails(game.buyItem('bench', at(19)), 'cannot_buy')
    await fails(game.buyItem('lamp', at(19)), 'cannot_buy')
    expect((await game.load(at(19))).balance).toBe(40)
  })
})

describe('library upgrade', () => {
  /** Reads on `days` different days, starting Monday Dec 14. */
  async function readDays(s: Setup, days: number) {
    for (let d = 0; d < days; d++) await read(s, 'mid', at(14 + d))
  }

  it('lv2 needs 6 quest days and 150 coins, once a week', async () => {
    const s = await setup()
    await readDays(s, 5)
    await fails(s.game.upgradeLibrary(at(18)), 'cannot_upgrade')
    expect(upgradePlan(await s.game.load(at(18)))).toMatchObject({
      targetLevel: 2, price: 150, canUpgrade: false, needs: { questDaysMissing: 1, coinsMissing: 0 },
    })
    await read(s, 'mid', at(19))
    const before = (await s.game.load(at(19))).balance
    await s.game.upgradeLibrary(at(19))
    const st = await s.game.load(at(19))
    expect(st.library.level).toBe(2)
    expect(st.balance).toBe(before - 150)
    expect(upgradePlan(st)!.needs).toMatchObject({ waitForNextWeek: true, quizMissing: true })
    expect(upgradePlan(await s.game.load(at(21)))!.needs.waitForNextWeek).toBe(false)
  })

  it('lv3: a failed quiz costs nothing and reopens next week; passing unlocks the upgrade', async () => {
    const s = await setup()
    const { game, bookId } = s
    await fails(game.submitQuiz(bookId, [true, true, true, true, true], at(14)), 'quiz_unavailable') // still lv1
    await readDays(s, 15)
    await game.upgradeLibrary(at(14 + 14)) // Mon Dec 28
    const now = at(29)
    const before = (await game.load(now)).balance
    expect((await game.submitQuiz(bookId, [true, true, false, false, false], now)).passed).toBe(false)
    expect((await game.load(now)).balance).toBe(before)
    await fails(game.submitQuiz(bookId, [true, true, true, true, true], now), 'quiz_unavailable')

    const nextWeek = new Date(2027, 0, 4, 10)
    expect((await game.submitQuiz(bookId, [true, true, true, false, false], nextWeek)).passed).toBe(true)
    await s.repo.addWalletTx({ id: 'gift', player_id: 'mut', amount: 400, reason: 'initial', ref: '', done_at: '', game_day: '2026-12-14' })
    await game.upgradeLibrary(nextWeek)
    const st = await game.load(nextWeek)
    expect(st.library.level).toBe(3)
    expect(upgradePlan(st)).toBeNull()
  })

  it('settings change the price and stay inside 3 to 7 days', async () => {
    const { game } = await setup()
    await game.updateSettings({ libraryDifficulty: 'easy', weeklyGoal: 3 }, at(19))
    const st = await game.load(at(19))
    expect(upgradePlan(st)!.price).toBe(250)
    expect(st.settings.weeklyGoal).toBe(3)
    await fails(game.updateSettings({ weeklyGoal: 2 }, at(19)), 'setting_invalid')
    await fails(game.updateSettings({ weeklyGoal: 8 }, at(19)), 'setting_invalid')
  })

  it('weeks away remove nothing', async () => {
    const s = await setup()
    await readDays(s, 2)
    await s.game.buyItem('bench', at(15))
    const a = await s.game.load(at(15))
    const b = await s.game.load(new Date(2027, 1, 20, 10))
    expect([b.balance, b.exp, b.library, b.ownedItemIds]).toEqual([a.balance, a.exp, a.library, a.ownedItemIds])
  })
})

describe('weekly goal and box', () => {
  it('pays 100 coins and one box on the 5th day, once, outside the daily cap', async () => {
    const s = await setup()
    for (let d = 14; d < 18; d++) expect((await read(s, 'tiny', at(d))).weeklyGoalReached).toBe(false)
    for (let i = 0; i < 2; i++) await s.game.load(at(18))
    const r = await read(s, 'big', at(18))
    expect(r.weeklyGoalReached).toBe(true)
    expect((await read(s, 'big', at(18))).weeklyGoalReached).toBe(false)
    expect((await read(s, 'big', at(18))).reward.capUsedAfter).toBe(150)
    expect((await read(s, 'tiny', at(19))).weeklyGoalReached).toBe(false)
    const st = await s.game.load(at(19))
    expect(st.wallet.filter(t => t.reason === 'weekly_reward').map(t => t.amount)).toEqual([100])
    expect(st.unopenedBoxes).toHaveLength(1)
    expect(st.weeklyClaimed).toBe(true)
    expect(st.weekSummary.questDays).toBe(6)
  })

  it('still pays when the cap is already full that day', async () => {
    const s = await setup()
    await s.game.updateSettings({ weeklyGoal: 3 }, at(14))
    await read(s, 'tiny', at(14))
    await read(s, 'tiny', at(15))
    await s.repo.addQuestRow({ ...(await s.game.load(at(15))).quests[0]!, id: 'full', game_day: '2026-12-16', coins: 150, quest_id: 'other' })
    const r = await read(s, 'big', at(16))
    expect(r.reward.coins).toBe(0)
    expect(r.weeklyGoalReached).toBe(true)
  })

  it('02:00 on Monday still counts for the old week', async () => {
    const s = await setup()
    await s.game.updateSettings({ weeklyGoal: 3 }, at(14))
    await read(s, 'tiny', at(18))
    await read(s, 'tiny', at(19))
    await read(s, 'tiny', at(21, 2))
    expect((await s.game.load(at(21, 2))).weeklyClaimed).toBe(true)
    const monday = await s.game.load(at(21))
    expect(monday.weeklyClaimed).toBe(false)
    expect(monday.weekSummary.questDays).toBe(0)
    expect(monday.unopenedBoxes).toHaveLength(1) // the box waits until opened
  })

  it('lowering the goal to what is already done pays at once; changing again never pays twice', async () => {
    const s = await setup()
    for (const d of [14, 15, 16]) await read(s, 'tiny', at(d))
    expect(await s.game.updateSettings({ weeklyGoal: 3 }, at(16))).toBe(true)
    expect(await s.game.updateSettings({ weeklyGoal: 7 }, at(16))).toBe(false)
    expect(await s.game.updateSettings({ weeklyGoal: 3 }, at(16))).toBe(false)
    const st = await s.game.load(at(16))
    expect(st.settings.weeklyGoal).toBe(3)
    expect(st.unopenedBoxes).toHaveLength(1)
    expect(st.wallet.filter(t => t.reason === 'weekly_reward')).toHaveLength(1)
  })

  it('a box gives a decoration not owned yet, or 30 coins when all are owned, and opens once', async () => {
    const s = await setup()
    const box = (week: string) => ({ id: `mut_${week}`, player_id: 'mut', week_start: week, opened_at: null, reward: null })
    await s.repo.commit({ boxes: [box('w1'), box('w2'), box('w3'), box('w4')] })
    const got = []
    for (const w of ['w1', 'w2', 'w3']) got.push(await s.game.openBox(`mut_${w}`, 0.999, at(19)))
    expect(new Set(got.map(g => g.type === 'decoration' && g.decorationId))).toEqual(new Set(['bench', 'lamp', 'flower_tree']))
    const before = (await s.game.load(at(19))).balance
    const double = await Promise.allSettled([s.game.openBox('mut_w4', 0, at(19)), s.game.openBox('mut_w4', 0, at(19))])
    expect(double.map(d => d.status)).toEqual(['fulfilled', 'rejected'])
    expect(double[0]).toMatchObject({ value: { type: 'coins', coins: 30 } })
    expect((await s.game.load(at(19))).balance).toBe(before + 30)
  })
})
