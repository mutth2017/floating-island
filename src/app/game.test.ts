import 'fake-indexeddb/auto'
import { describe, it, expect } from 'vitest'
import { createRepo } from '../storage/repo'
import { Game, type GameErrorCode } from './game'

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
