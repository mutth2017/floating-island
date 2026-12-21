import 'fake-indexeddb/auto'
import { openDB } from 'idb'
import { describe, it, expect } from 'vitest'
import { Game } from '../app/game'
import { PHASE2_STORES } from './db'
import { exportAll, type ExportData } from './exportImport'
import { createRepo } from './repo'

// The player's own export (never committed) is used when it is there, next to the made-up one.
const files = {
  ...import.meta.glob<string>('./fixtures/phase1-export.json', { eager: true, query: '?raw', import: 'default' }),
  ...import.meta.glob<string>('../../reference/phase1-export.json', { eager: true, query: '?raw', import: 'default' }),
}
const now = new Date(2026, 11, 28, 20, 0)
const PHASE1_LISTS = ['quests', 'books', 'wallet', 'buildings', 'inventory', 'photos', 'dailyPicks', 'quizAttempts', 'boxes'] as const
let seq = 0

const byId = (rows: readonly { id: string }[] = []) => [...rows].sort((a, b) => (a.id < b.id ? -1 : 1))
function expectPhase1Kept(after: ExportData, before: ExportData) {
  for (const name of PHASE1_LISTS) expect(byId(after[name]), name).toEqual(byId(before[name]))
  expect(after.settings).toEqual(before.settings)
}

describe.each(Object.entries(files))('phase 1 export %s', (_name, json) => {
  const before = JSON.parse(json) as ExportData

  it('imports into phase 2 with nothing lost', async () => {
    const repo = await createRepo(`mig-${++seq}`, true)
    const game = new Game(repo, 'mut', true)
    await game.importJson(json)
    const s = await game.load(now)
    expect(s.balance).toBe(before.wallet.reduce((sum, t) => sum + t.amount, 0))
    expect(s.books).toHaveLength(before.books.length)
    expect(s.library.level).toBe(before.buildings.find(b => b.buildingId === 'library')!.level)
    expect([...s.ownedItemIds].sort()).toEqual(before.inventory.map(i => i.itemId).sort())
    expectPhase1Kept(JSON.parse(await exportAll(repo, 'mut')), before)

    expect(s.phase2!.animals).toMatchObject([{ player_id: 'mut', animal_id: 'orange_cat', rank: 'D', count: 1 }])
    expect(s.phase2!.companion).toEqual([{ id: 'mut', player_id: 'mut', animal_id: 'orange_cat' }])
    expect(s.phase2!.buildingTiers).toHaveLength(8)
    expect(s.phase2!.buildingTiers.find(t => t.building_id === 'library')!.tier).toBe(before.settings!.libraryDifficulty)
  })

  it('upgrades an existing phase 1 database in place, once', async () => {
    const name = `mig-${++seq}`
    const old = await createRepo(name)
    await new Game(old).importJson(json)
    old.close()
    const repo = await createRepo(name, true)
    const game = new Game(repo, 'mut', true)
    const first = await game.load(now)
    expect(await game.load(now)).toEqual(first)
    const after = JSON.parse(await exportAll(repo, 'mut')) as ExportData
    expect(after.version).toBe(3)
    expectPhase1Kept(after, before)
    for (const store of PHASE2_STORES) for (const row of after[store]!) expect(row.player_id).toBe('mut')
  })

  it('a version 3 backup restores phase 2 data too', async () => {
    const repo = await createRepo(`mig-${++seq}`, true)
    const game = new Game(repo, 'mut', true)
    await game.importJson(json)
    await game.load(now)
    await repo.commit({ drugCards: [{ id: 'c1', player_id: 'mut', name: 'ก', group: 'ข', indication: 'ค', side_effect: 'ง', created_at: '' }] })
    const backup = await game.exportJson()
    const other = await createRepo(`mig-${++seq}`, true)
    await new Game(other, 'mut', true).importJson(backup)
    expect((await other.getPhase2('mut')).drugCards).toHaveLength(1)
  })

  it('tells what an old file would remove, and changes nothing by asking', async () => {
    const repo = await createRepo(`mig-${++seq}`, true)
    const game = new Game(repo, 'mut', true)
    await game.importJson(json)
    await game.load(now)
    const none = { quests: 0, books: 0, buildings: 0, animals: 0, eggs: 0, drugCards: 0 }
    expect(await game.importLosses(json)).toEqual({ ...none, eggs: (await repo.getPhase2('mut')).eggs.length })

    await game.build('garden', now)
    await repo.commit({
      drugCards: [{ id: 'c1', player_id: 'mut', name: 'ก', group: 'ข', indication: 'ค', side_effect: 'ง', created_at: '' }],
      animals: [{ id: 'mut_grey_wolf', player_id: 'mut', animal_id: 'grey_wolf', rank: 'B', count: 1, affection: 0, obtained_at: '' }],
    })
    expect(await game.importLosses(json)).toMatchObject({ quests: 0, buildings: 1, animals: 1, drugCards: 1 })
    expect(await game.importLosses(await game.exportJson())).toEqual(none)
    await expect(game.importLosses('{}')).rejects.toThrow()
    expect((await repo.getPhase2('mut')).drugCards).toHaveLength(1)
  })

  it('remembers the day of the last backup', async () => {
    const game = new Game(await createRepo(`mig-${++seq}`, true), 'mut', true)
    await game.importJson(json)
    await game.markBackup(now)
    const { settings } = await game.load(now)
    expect(settings).toEqual({ ...before.settings, lastBackupDay: '2026-12-28' })
  })
})

describe('with the switch off', () => {
  it('the database and export stay at phase 1', async () => {
    const name = `off-${++seq}`
    const repo = await createRepo(name)
    const game = new Game(repo)
    expect((await game.load(now)).phase2).toBeNull()
    expect(JSON.parse(await game.exportJson()).version).toBe(2)
    expect((await repo.getBuildings('mut')).map(b => b.buildingId)).toEqual(['library'])
    repo.close()
    const raw = await openDB(name)
    expect(raw.version).toBe(2)
    expect([...raw.objectStoreNames]).not.toContain('eggs')
    raw.close()
  })

  it('still opens after phase 2 was used, and backups keep the phase 2 data', async () => {
    const name = `off-${++seq}`
    const on = await createRepo(name, true)
    await new Game(on, 'mut', true).load(now)
    const off = await createRepo(name) // the other connection is still open
    const game = new Game(off)
    const s = await game.load(now)
    expect([s.balance, s.phase2]).toEqual([100, null])
    expect(JSON.parse(await game.exportJson()).animals).toHaveLength(1)
  })
})
