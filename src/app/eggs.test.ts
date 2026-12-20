import 'fake-indexeddb/auto'
import { describe, it, expect } from 'vitest'
import { seededRng } from '../engine/rng'
import { createRepo } from '../storage/repo'
import { buildingEggProgress, Game, previewReward, questDef, unopenedEggs, type GameErrorCode } from './game'

let seq = 0
const at = (day: number, hour = 10) => new Date(2026, 10, day, hour) // November: 1 Nov is a Sunday
const fails = (p: Promise<unknown>, code: GameErrorCode) => expect(p).rejects.toMatchObject({ code })

async function setup() {
  const repo = await createRepo(`eggs-${++seq}`, true)
  const game = new Game(repo, 'mut', true)
  await game.load(at(1))
  await game.build('garden', at(1))
  const tiny = async (now: Date) => {
    await game.pickQuest('garden_tiny', now)
    const pick = (await game.load(now)).picks.at(-1)!
    await game.submitQuest({
      pickId: pick.id, questId: 'garden_tiny', bookId: '', startPage: 0, endPage: 0, photo: null, summary: [],
      answers: [{ honor: true }],
    }, now)
  }
  const eggs = async (now: Date) => unopenedEggs(await game.load(now)).map(e => e.type)
  return { repo, game, tiny, eggs }
}

describe('eggs from quests', () => {
  it('10 days in one building give one egg; more quests on the same day do not count', async () => {
    const { game, tiny, eggs } = await setup()
    for (let i = 0; i < 3; i++) await tiny(at(2))
    expect(buildingEggProgress((await game.load(at(2))).phase2!.buildings.find(b => b.buildingId === 'garden')!).current).toBe(1)
    for (let day = 3; day <= 10; day++) await tiny(at(day))
    expect((await eggs(at(10))).filter(t => t === 'building')).toEqual([])
    await tiny(at(12)) // a missed day changes nothing
    expect((await eggs(at(12))).filter(t => t === 'building')).toEqual(['building'])
    expect((await eggs(at(13))).filter(t => t === 'building')).toEqual(['building']) // reading again adds nothing
  })

  it('coins never make eggs: building, upgrading and shopping leave none', async () => {
    const { repo, game, eggs } = await setup()
    await repo.addWalletTx({ id: 'gift', player_id: 'mut', amount: 9000, reason: 'box_reward', ref: '', done_at: '', game_day: '2026-11-01' })
    const garden = (await repo.getBuilding('mut', 'garden'))!
    await repo.saveBuilding({ ...garden, questDays: Array.from({ length: 9 }, (_, i) => `2026-10-0${i + 1}`) })
    for (const id of ['pharmacy', 'stadium', 'market']) await game.build(id, at(2))
    await game.upgradeBuilding('library', at(2)).catch(() => {})
    await game.buyItem('bench', at(2))
    expect(await eggs(at(2))).toEqual([])
  })

  it('golden egg after 4 weekly goals, and eggs for what was done in phase 1', async () => {
    const { repo, eggs } = await setup()
    const library = (await repo.getBuilding('mut', 'library'))!
    await repo.saveBuilding({ ...library, questDays: Array.from({ length: 21 }, (_, i) => `2026-09-${String(i + 1).padStart(2, '0')}`) })
    for (let i = 1; i <= 4; i++) {
      await repo.commit({ boxes: [{ id: `box${i}`, player_id: 'mut', week_start: `2026-10-0${i}`, opened_at: null } as never] })
    }
    expect((await eggs(at(2))).sort()).toEqual(['building', 'building', 'golden'])
  })
})

describe('opening eggs', () => {
  async function withEggs(days: number) {
    const s = await setup()
    const library = (await s.repo.getBuilding('mut', 'library'))!
    await s.repo.saveBuilding({ ...library, questDays: Array.from({ length: days }, (_, i) => new Date(Date.UTC(2025, 0, i + 1)).toISOString().slice(0, 10)) })
    return s
  }

  it('saves the result, counts pity, and gives affection instead of coins for a duplicate', async () => {
    const { game } = await withEggs(120)
    const before = await game.load(at(2))
    const ids = unopenedEggs(before).map(e => e.id)
    expect(ids).toHaveLength(12)
    for (let i = 0; i < 10; i++) {
      const hatched = await game.openEgg(ids[i]!, () => 0, at(2))
      expect(hatched).toMatchObject({ isNew: false, affection: i + 1, egg: { rank: 'D', animal_id: 'orange_cat', pity_counter: i } })
    }
    const lucky = await game.openEgg(ids[10]!, () => 0, at(2))
    expect(lucky).toMatchObject({ isNew: true, affection: 0, animal: { rank: 'B' }, egg: { pity_counter: 10 } })
    const s = await game.load(at(2))
    expect(s.balance).toBe(before.balance)
    expect(unopenedEggs(s)).toHaveLength(1)
    expect(s.phase2!.animals).toHaveLength(2)
    expect(s.phase2!.eggProgress.find(p => p.source === 'pity')!.counted).toBe(0)
    expect(s.phase2!.eggs.find(e => e.id === ids[0])!.opened_at).toContain('2026-11-02')
  })

  it('opens an egg only once, even on a double tap', async () => {
    const { game } = await withEggs(10)
    const [egg] = unopenedEggs(await game.load(at(2)))
    const both = await Promise.allSettled([1, 2].map(seed => game.openEgg(egg!.id, seededRng(seed), at(2))))
    expect(both.map(b => b.status)).toEqual(['fulfilled', 'rejected'])
    await fails(game.openEgg(egg!.id, seededRng(1), at(2)), 'egg_missing')
    await fails(game.openEgg('nope', seededRng(1), at(2)), 'egg_missing')
  })

  it('the chosen companion changes the coin bonus; only owned animals can be chosen', async () => {
    const { game } = await withEggs(10)
    await fails(game.setCompanion('baby_phoenix', at(2)), 'animal_missing')
    const [egg] = unopenedEggs(await game.load(at(2)))
    const { animal } = await game.openEgg(egg!.id, () => 0.999, at(2))
    expect(animal.rank).toBe('S')
    expect(previewReward(await game.load(at(2)), questDef('library_big')).coins).toBe(63) // cat
    await game.setCompanion(animal.id, at(2))
    expect(previewReward(await game.load(at(2)), questDef('garden_big')).coins).toBe(66)
  })
})
