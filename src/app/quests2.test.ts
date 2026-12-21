import 'fake-indexeddb/auto'
import { describe, it, expect } from 'vitest'
import { PHASE2_QUESTS } from '../data/quests'
import type { EvidenceField, FieldAnswer } from '../engine/questEvidence'
import { seededRng } from '../engine/rng'
import type { Language } from '../storage/db'
import { createRepo } from '../storage/repo'
import { chineseWeek, drugQuiz, englishStreak, Game, questBlock, questDef, type GameErrorCode } from './game'

let seq = 0
const at = (day: number, hour = 10) => new Date(2026, 11, day, hour)
const fails = (p: Promise<unknown>, code: GameErrorCode) => expect(p).rejects.toMatchObject({ code })
const CARD = (n: number) => ({ name: `ยา${n}`, group: `ก${n}`, indication: `ข${n}`, side_effect: `ค${n}` })

async function setup(...buildings: string[]) {
  const repo = await createRepo(`q2-${++seq}`, true)
  const game = new Game(repo, 'mut', true)
  await game.load(at(1))
  await repo.addWalletTx({ id: 'gift', player_id: 'mut', amount: 5000, reason: 'box_reward', ref: '', done_at: '', game_day: '2026-12-01' })
  for (const b of buildings) await game.build(b, at(1))

  const answer = (field: EvidenceField, quiz: FieldAnswer): FieldAnswer => {
    switch (field.kind) {
      case 'honor': return { honor: true }
      case 'number': return { number: field.min }
      case 'lines': return { lines: Array(field.count).fill('ก') }
      case 'link': return { link: 'example.com/a' }
      case 'photo': return { photo: 'data:image/jpeg;base64,AA==' }
      case 'drugCard': return { card: CARD(9) }
      case 'drugQuiz': return quiz
      case 'choice': return { option: 0, answer: answer(field.options[0]!.field, quiz) }
    }
  }
  const pick = async (questId: string, now: Date) => {
    await game.pickQuest(questId, now)
    return (await game.load(now)).picks.at(-1)!
  }
  /** Picks and completes one quest that needs no book. */
  const complete = async (questId: string, now: Date, language?: Language) => {
    const p = await pick(questId, now)
    const def = questDef(questId)
    const questions = drugQuiz(await game.load(now), def, seededRng(1))
    const quiz = { quiz: { questions, answers: questions.map(q => q.answer) } }
    return game.submitQuest({
      pickId: p.id, questId, bookId: '', startPage: 0, endPage: 0, photo: null, summary: [],
      answers: def.fields!.map(f => answer(f, quiz)), language,
    }, now)
  }
  return { repo, game, pick, complete }
}

describe('quests of every building', () => {
  it('each non-book quest can be completed and saves a row for its own building', async () => {
    const ids = ['pharmacy', 'stadium', 'market', 'fund', 'harbor', 'garden', 'village']
    const { game, complete } = await setup(...ids)
    for (let n = 1; n <= 4; n++) await game.saveDrugCard(CARD(n), at(1))
    const quests = PHASE2_QUESTS.filter(q => q.pagesRequired === 0 && !q.bonus)
    for (const [i, q] of quests.entries()) {
      const { quest, reward } = await complete(q.id, at(2 + i))
      expect(quest).toMatchObject({ area: q.area, size: q.size, player_id: 'mut', source: 'game' })
      expect(quest.evidence_value, q.id).not.toBe('')
      expect(reward.coins, q.id).toBeGreaterThan(0)
    }
    const s = await game.load(at(30))
    expect(s.phase2!.drugCards).toHaveLength(5)
    expect(s.phase2!.buildings.find(b => b.buildingId === 'stadium')!.questDays).toHaveLength(4)
  })

  it('a deleted card is gone from the quiz, the other cards and finished quests stay', async () => {
    const { game, complete } = await setup('pharmacy')
    for (let n = 1; n <= 5; n++) await game.saveDrugCard(CARD(n), at(1))
    await complete('pharmacy_mid', at(2))
    const before = await game.load(at(2))
    await game.deleteDrugCard(before.phase2!.drugCards.find(c => c.name === 'ยา3')!.id)
    const s = await game.load(at(2))
    expect(s.phase2!.drugCards.map(c => c.name).sort()).toEqual(['ยา1', 'ยา2', 'ยา4', 'ยา5'])
    expect(s.quests).toEqual(before.quests)
    expect(s.balance).toBe(before.balance)
    const text = JSON.stringify(drugQuiz(s, questDef('pharmacy_big'), seededRng(1)))
    expect(text).not.toMatch(/[กขคา]3/)
  })

  it('the 150 cap and the 3 places are shared by all buildings', async () => {
    const { game, complete } = await setup('stadium', 'village')
    const coins = []
    for (const id of ['stadium_big', 'village_big', 'stadium_big']) coins.push((await complete(id, at(5))).reward.coins)
    expect(coins).toEqual([63, 63, 24])
    expect((await game.load(at(5))).questCoinsToday).toBe(150)
    await fails(game.pickQuest('library_tiny', at(5)), 'picks_full')
  })

  it('+20% is counted per building, and never on its first quest', async () => {
    const { complete } = await setup('stadium', 'village')
    expect((await complete('stadium_big', at(2))).reward).toMatchObject({ areaForgotten: false, coins: 63 })
    await complete('stadium_big', at(6))
    expect((await complete('village_big', at(10))).reward.areaForgotten).toBe(false) // first ever here
    expect((await complete('stadium_big', at(10))).reward.areaForgotten).toBe(false) // 4 days
    await complete('stadium_tiny', at(14))
    expect((await complete('village_big', at(15))).reward).toMatchObject({ areaForgotten: true, coins: 75 })
    expect((await complete('stadium_big', at(15))).reward.areaForgotten).toBe(false)
  })

  it('a building that is not built has no quests, and bad evidence changes nothing', async () => {
    const { game, pick } = await setup('stadium')
    await fails(game.pickQuest('garden_tiny', at(5)), 'not_built')
    const p = await pick('stadium_small', at(5))
    const before = await game.load(at(5))
    const send = (answers: FieldAnswer[]) => game.submitQuest({
      pickId: p.id, questId: 'stadium_small', bookId: '', startPage: 0, endPage: 0, photo: null, summary: [], answers,
    }, at(5))
    await fails(send([]), 'number_missing')
    await fails(send([{ number: 2999 }]), 'number_low')
    expect(await game.load(at(5))).toEqual(before)
  })
})

describe('market books', () => {
  it('are separate from library books', async () => {
    const { game, pick } = await setup('market')
    await game.saveBook({ title: 'A', totalPages: 300, lastReadPage: 0 })
    await game.saveBook({ title: 'B', totalPages: 300, lastReadPage: 0, buildingId: 'market' })
    const { books } = await game.load(at(5))
    const [a, b] = ['A', 'B'].map(t => books.find(x => x.title === t)!)
    const p = await pick('market_mid', at(5))
    const input = { pickId: p.id, questId: 'market_mid', startPage: 1, endPage: 20, photo: null, summary: [], answers: [{ lines: ['ลองขายออนไลน์'] }] }
    await fails(game.submitQuest({ ...input, bookId: a!.id }, at(5)), 'book_missing')
    await fails(game.submitQuest({ ...input, bookId: b!.id, answers: [] }, at(5)), 'lines_missing')
    const { quest } = await game.submitQuest({ ...input, bookId: b!.id }, at(5))
    expect(quest).toMatchObject({ area: 'market', start_page: 1, end_page: 20, summary: ['ลองขายออนไลน์'] })
  })
})

describe('pharmacy', () => {
  it('quizzes open at 4 cards; a failed quiz can be tried again at once', async () => {
    const { game, pick } = await setup('pharmacy')
    for (let n = 1; n <= 3; n++) await game.saveDrugCard(CARD(n), at(5))
    await fails(game.pickQuest('pharmacy_mid', at(5)), 'cards_needed')
    await game.saveDrugCard(CARD(4), at(5))
    const p = await pick('pharmacy_mid', at(5))
    const questions = drugQuiz(await game.load(at(5)), questDef('pharmacy_mid'), seededRng(3))
    const send = (answers: number[]) => game.submitQuest({
      pickId: p.id, questId: 'pharmacy_mid', bookId: '', startPage: 0, endPage: 0, photo: null, summary: [], answers: [{ quiz: { questions, answers } }],
    }, at(5))
    await fails(send([-1, -1, -1, -1, -1]), 'drug_quiz_failed')
    expect((await send(questions.map(q => q.answer))).quest.evidence_value).toBe('ควิซ 5/5')
  })
})

describe('harbor', () => {
  it('3 English days in a row open one extra quest outside the 3 places; a missed day costs nothing', async () => {
    const { game, complete } = await setup('harbor', 'village')
    await complete('harbor_tiny', at(5), 'en')
    await complete('harbor_tiny', at(6), 'en')
    await fails(game.pickQuest('harbor_bonus', at(6)), 'bonus_locked')
    await complete('harbor_tiny', at(8), 'en') // missed the 7th
    const balance = (await game.load(at(8))).balance
    await complete('harbor_tiny', at(9), 'en')
    await complete('harbor_tiny', at(10), 'en')
    await complete('village_tiny', at(10))
    await complete('village_tiny', at(10))
    expect((await game.load(at(10))).balance).toBeGreaterThan(balance)
    expect((await complete('harbor_bonus', at(10))).quest.language).toBe('en')
    await fails(game.pickQuest('harbor_bonus', at(10)), 'once_per_day')
    expect(englishStreak(await game.load(at(10))).days).toBe(3)
  })

  it('Chinese pays the same, does not count as English, and moves through weekly topics', async () => {
    const { game, complete } = await setup('harbor')
    const zh = await complete('harbor_mid', at(7), 'zh')
    const en = await complete('harbor_mid', at(8), 'en')
    expect(zh.reward.coins).toBe(en.reward.coins)
    const s = await game.load(at(8))
    expect(englishStreak(s).days).toBe(1)
    expect(s.phase2!.languageTrack).toEqual([{ id: 'mut', player_id: 'mut', language: 'en', zh_start_week: '2026-12-07' }])
    expect(chineseWeek(await game.load(at(21)))).toBe(3)
  })
})

describe('garden', () => {
  it('sleep is confirmed in the morning, once a day', async () => {
    const { game, complete } = await setup('garden')
    const def = questDef('garden_big')
    const s0 = await game.load(at(5))
    expect([3, 4, 11, 12, 22].map(h => questBlock(s0, def, at(5, h))))
      .toEqual(['wrong_hour', null, null, 'wrong_hour', 'wrong_hour'])
    await complete('garden_big', at(5, 8))
    await fails(game.pickQuest('garden_big', at(5, 9)), 'once_per_day')
  })
})

describe('switching phase 2 off again', () => {
  it('keeps coins and finished quests, and an unfinished phase 2 pick does not hold a place', async () => {
    const { repo, game, pick, complete } = await setup('garden')
    await complete('garden_small', at(5))
    await pick('garden_tiny', at(5))
    const on = await game.load(at(5))
    const phase1 = new Game(repo, 'mut')
    const off = await phase1.load(at(5))
    expect(off.balance).toBe(on.balance)
    expect(off.quests).toHaveLength(1)
    expect(off.picks.map(p => p.questId)).toEqual(['garden_small'])
    await phase1.pickQuest('library_tiny', at(5))
    await phase1.pickQuest('library_tiny', at(5))
    await fails(phase1.pickQuest('library_tiny', at(5)), 'picks_full')
    await fails(phase1.pickQuest('garden_tiny', at(5)), 'not_built')
  })
})
