import 'fake-indexeddb/auto'
import { describe, it, expect } from 'vitest'
import { BUILDINGS } from '../data/buildings'
import { BUILDING_QUIZZES } from '../data/quizQuestions'
import { createRepo } from '../storage/repo'
import { buildQuote, Game, tierOf, upgradePlan, type GameErrorCode } from './game'

let seq = 0
const at = (day: number, hour = 10) => new Date(2026, 11, day, hour)
const fails = (p: Promise<unknown>, code: GameErrorCode) => expect(p).rejects.toMatchObject({ code })

async function setup(coins = 0) {
  const repo = await createRepo(`town-${++seq}`, true)
  const game = new Game(repo, 'mut', true)
  await game.load(at(14))
  if (coins) await repo.addWalletTx({ id: 'gift', player_id: 'mut', amount: coins, reason: 'box_reward', ref: '', done_at: '', game_day: '2026-12-14' })
  /** Pretends the building was used on many days. */
  const addDays = async (id: string, days: number) => {
    const row = (await repo.getBuilding('mut', id))!
    await repo.saveBuilding({ ...row, questDays: Array.from({ length: days }, (_, i) => `2026-11-${String(i + 1).padStart(2, '0')}`) })
  }
  return { repo, game, addDays }
}

describe('building the town', () => {
  it('library + 2 free, then 250 each; not without coins, not twice', async () => {
    const { game, repo } = await setup()
    await game.build('pharmacy', at(14))
    await game.build('harbor', at(14))
    let s = await game.load(at(14))
    expect(s.balance).toBe(100)
    expect(buildQuote(s, 'garden')).toMatchObject({ price: 250, freeLeft: 0, canBuild: false, coinsMissing: 150 })
    await fails(game.build('garden', at(14)), 'cannot_build')
    await fails(game.build('harbor', at(14)), 'cannot_build')
    await fails(game.build('castle', at(14)), 'unknown_item')
    await repo.addWalletTx({ id: 'gift', player_id: 'mut', amount: 200, reason: 'box_reward', ref: '', done_at: '', game_day: '2026-12-14' })
    const double = await Promise.allSettled([game.build('garden', at(14)), game.build('garden', at(14))])
    expect(double.map(d => d.status)).toEqual(['fulfilled', 'rejected'])
    s = await game.load(at(14))
    expect(s.balance).toBe(50)
    expect(s.phase2!.buildings).toHaveLength(4)
  })

  it('tiers must fill the quota, and set the upgrade price of each building', async () => {
    const { game } = await setup()
    await game.build('pharmacy', at(14))
    const s = await game.load(at(14))
    const tiers = Object.fromEntries(BUILDINGS.map(b => [b.id, tierOf(s, b.id)]))
    await fails(game.setTiers({ ...tiers, library: 'easy' }, at(14)), 'tiers_invalid')
    const swap = BUILDINGS.find(b => tiers[b.id] === 'easy')!.id
    await game.setTiers({ ...tiers, library: 'easy', [swap]: 'hard' }, at(14))
    const after = await game.load(at(14))
    expect(upgradePlan(after)!.price).toBe(250)
    expect(after.settings.libraryDifficulty).toBe('easy')
    expect(upgradePlan(after, 'garden')).toBeNull() // not built
  })

  it('a third upgrade in one week is refused, whatever the building', async () => {
    const { game, addDays } = await setup(3000)
    await game.build('pharmacy', at(14))
    await game.build('harbor', at(14))
    for (const id of ['library', 'pharmacy', 'harbor']) await addDays(id, 10)
    await game.upgradeBuilding('library', at(14))
    await fails(game.upgradeBuilding('library', at(14)), 'cannot_upgrade')
    await game.upgradeBuilding('pharmacy', at(15))
    await fails(game.upgradeBuilding('harbor', at(16)), 'cannot_upgrade')
    expect(upgradePlan(await game.load(at(16)), 'harbor')!.needs.waitForNextWeek).toBe(true)
    await game.upgradeBuilding('harbor', at(21))
    expect((await game.load(at(21))).phase2!.buildings.every(b => b.level === 2)).toBe(true)
  })

  it('level 3 of any building needs its own quiz', async () => {
    const { game, addDays } = await setup(3000)
    await game.build('garden', at(14))
    await addDays('garden', 25)
    await game.upgradeBuilding('garden', at(14))
    await fails(game.upgradeBuilding('garden', at(21)), 'cannot_upgrade')
    expect((await game.submitQuiz('', [true, true, true, true, true], at(21), 'garden')).passed).toBe(true)
    await game.upgradeBuilding('garden', at(21))
    expect((await game.load(at(21))).phase2!.buildings.find(b => b.buildingId === 'garden')!.level).toBe(3)
  })

  it('every building has 5 quiz questions', () => {
    for (const b of BUILDINGS) expect(BUILDING_QUIZZES[b.id], b.id).toHaveLength(5)
  })

  it('nothing can be built with the switch off', async () => {
    const game = new Game(await createRepo(`town-${++seq}`))
    await game.load(at(14))
    await fails(game.build('garden', at(14)), 'cannot_build')
  })
})
