import 'fake-indexeddb/auto'
import { describe, it, expect } from 'vitest'
import { createRepo } from './repo'
import { exportAll, importAll } from './exportImport'
import type { QuestRow } from './db'

let dbSeq = 0
const freshRepo = () => createRepo(`test-db-${++dbSeq}`)

// --- helper quest row ---
function makeQuest(overrides: Partial<QuestRow> = {}): QuestRow {
  return {
    id: `q_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    player_id: 'mut',
    title: 'อ่าน 20 หน้า',
    area: 'library',
    size: 'mid',
    evidence_type: 'photo',
    evidence_value: 'หน้า 1–20',
    done_at: '2026-12-19T10:00:00+07:00',
    game_day: '2026-12-19',
    coins: 30,
    source: 'game',
    ...overrides,
  }
}

// ===========================================================================
// initPlayer
// ===========================================================================

describe('initPlayer', () => {
  it('gives 100 starting coins on first call', async () => {
    const repo = await freshRepo()
    await repo.initPlayer('mut')
    expect(await repo.getBalance('mut')).toBe(100)
  })

  it('calling initPlayer twice still gives only 100 coins (เปิดเกมซ้ำไม่ได้ 100 ซ้ำ)', async () => {
    const repo = await freshRepo()
    await repo.initPlayer('mut')
    await repo.initPlayer('mut')
    expect(await repo.getBalance('mut')).toBe(100)
  })

  it('creates default settings (weeklyGoal=5, difficulty=hard)', async () => {
    const repo = await freshRepo()
    await repo.initPlayer('mut')
    const s = await repo.getSettings('mut')
    expect(s?.weeklyGoal).toBe(5)
    expect(s?.libraryDifficulty).toBe('hard')
    expect(s?.weeklyGoalClaimedWeek).toBe('')
  })

  it('creates library building at level 1 with empty questDays', async () => {
    const repo = await freshRepo()
    await repo.initPlayer('mut')
    const b = await repo.getBuilding('mut', 'library')
    expect(b?.level).toBe(1)
    expect(b?.difficulty).toBe('hard')
    expect(b?.questDays).toEqual([])
  })

  it('isPlayerInitialized returns false before init, true after', async () => {
    const repo = await freshRepo()
    expect(await repo.isPlayerInitialized('mut')).toBe(false)
    await repo.initPlayer('mut')
    expect(await repo.isPlayerInitialized('mut')).toBe(true)
  })
})

// ===========================================================================
// quests
// ===========================================================================

describe('quests', () => {
  it('saves and retrieves a quest row with all SPEC fields', async () => {
    const repo = await freshRepo()
    const quest = makeQuest({ id: 'q_20261219_01', evidence_value: 'หน้า 45 ถึง 65', coins: 31 })
    await repo.addQuestRow(quest)
    const all = await repo.getQuestsForPlayer('mut')
    expect(all).toHaveLength(1)
    expect(all[0]).toEqual(quest)
  })

  it('filters by game day correctly', async () => {
    const repo = await freshRepo()
    await repo.addQuestRow(makeQuest({ id: 'q1', game_day: '2026-12-19' }))
    await repo.addQuestRow(makeQuest({ id: 'q2', game_day: '2026-12-20' }))
    await repo.addQuestRow(makeQuest({ id: 'q3', game_day: '2026-12-20' }))
    expect(await repo.getQuestsForDay('mut', '2026-12-19')).toHaveLength(1)
    expect(await repo.getQuestsForDay('mut', '2026-12-20')).toHaveLength(2)
  })
})

// ===========================================================================
// wallet
// ===========================================================================

describe('wallet', () => {
  it('balance = sum of all transactions (earn + spend)', async () => {
    const repo = await freshRepo()
    await repo.addWalletTx({ id: 'tx1', player_id: 'mut', amount: 100,  reason: 'initial',       ref: 'game_start', done_at: '2026-12-19T00:00:00Z', game_day: '2026-12-18' })
    await repo.addWalletTx({ id: 'tx2', player_id: 'mut', amount: 31,   reason: 'quest',          ref: 'q1',         done_at: '2026-12-19T10:00:00Z', game_day: '2026-12-19' })
    await repo.addWalletTx({ id: 'tx3', player_id: 'mut', amount: -40,  reason: 'shop_purchase',  ref: 'bench',      done_at: '2026-12-19T11:00:00Z', game_day: '2026-12-19' })
    expect(await repo.getBalance('mut')).toBe(91) // 100 + 31 - 40
  })

  it('getQuestCoinsForDay sums only quest transactions for that day', async () => {
    const repo = await freshRepo()
    await repo.addWalletTx({ id: 'tx1', player_id: 'mut', amount: 100, reason: 'initial',      ref: '', done_at: '2026-12-18T00:00:00Z', game_day: '2026-12-18' })
    await repo.addWalletTx({ id: 'tx2', player_id: 'mut', amount: 31,  reason: 'quest',        ref: '', done_at: '2026-12-19T10:00:00Z', game_day: '2026-12-19' })
    await repo.addWalletTx({ id: 'tx3', player_id: 'mut', amount: 63,  reason: 'quest',        ref: '', done_at: '2026-12-19T11:00:00Z', game_day: '2026-12-19' })
    await repo.addWalletTx({ id: 'tx4', player_id: 'mut', amount: 100, reason: 'weekly_reward', ref: '', done_at: '2026-12-19T12:00:00Z', game_day: '2026-12-19' })
    expect(await repo.getQuestCoinsForDay('mut', '2026-12-19')).toBe(94) // 31+63 only
  })
})

// ===========================================================================
// books
// ===========================================================================

describe('books', () => {
  it('saves and retrieves a book', async () => {
    const repo = await freshRepo()
    const book = { id: 'book_1', player_id: 'mut', title: 'Atomic Habits', totalPages: 300, lastReadPage: 65 }
    await repo.saveBook(book)
    expect(await repo.getBook('book_1')).toEqual(book)
    expect(await repo.getBooks('mut')).toHaveLength(1)
  })

  it('updates lastReadPage on overwrite', async () => {
    const repo = await freshRepo()
    const book = { id: 'book_1', player_id: 'mut', title: 'Test', totalPages: 100, lastReadPage: 20 }
    await repo.saveBook(book)
    await repo.saveBook({ ...book, lastReadPage: 65 })
    expect((await repo.getBook('book_1'))?.lastReadPage).toBe(65)
  })
})

// ===========================================================================
// buildings
// ===========================================================================

describe('buildings', () => {
  it('saves and retrieves building state', async () => {
    const repo = await freshRepo()
    const building = {
      id: 'mut_library', player_id: 'mut', buildingId: 'library',
      level: 2 as const, difficulty: 'hard' as const,
      questDays: ['2026-12-14', '2026-12-15'],
    }
    await repo.saveBuilding(building)
    expect(await repo.getBuilding('mut', 'library')).toEqual(building)
  })
})

// ===========================================================================
// inventory
// ===========================================================================

describe('inventory', () => {
  it('saves and retrieves inventory items', async () => {
    const repo = await freshRepo()
    await repo.setInventoryItem({ id: 'mut_bench',       player_id: 'mut', itemId: 'bench',      quantity: 1 })
    await repo.setInventoryItem({ id: 'mut_flower_tree', player_id: 'mut', itemId: 'flower_tree', quantity: 1 })
    const inv = await repo.getInventory('mut')
    expect(inv).toHaveLength(2)
    expect(inv.map(i => i.itemId).sort()).toEqual(['bench', 'flower_tree'])
  })
})

// ===========================================================================
// settings
// ===========================================================================

describe('settings', () => {
  it('saves and retrieves settings', async () => {
    const repo = await freshRepo()
    const s = { id: 'mut', player_id: 'mut', weeklyGoal: 7, libraryDifficulty: 'medium' as const, weeklyGoalClaimedWeek: '2026-12-14' }
    await repo.saveSettings(s)
    expect(await repo.getSettings('mut')).toEqual(s)
  })
})

// ===========================================================================
// clearPlayerData
// ===========================================================================

describe('clearPlayerData', () => {
  it('removes all data for the player', async () => {
    const repo = await freshRepo()
    await repo.initPlayer('mut')
    await repo.addQuestRow(makeQuest({ id: 'q1' }))
    await repo.clearPlayerData('mut')
    expect(await repo.getQuestsForPlayer('mut')).toHaveLength(0)
    expect(await repo.getBalance('mut')).toBe(0)
    expect(await repo.getSettings('mut')).toBeUndefined()
    expect(await repo.getBuildings('mut')).toHaveLength(0)
  })
})

// ===========================================================================
// export / import round-trip
// ===========================================================================

describe('export / import', () => {
  it('round-trip: data is identical after export then import', async () => {
    const repo = await freshRepo()
    await repo.initPlayer('mut')
    await repo.addQuestRow(makeQuest({ id: 'q1', coins: 31 }))
    await repo.saveBook({ id: 'b1', player_id: 'mut', title: 'Atomic Habits', totalPages: 300, lastReadPage: 65 })
    await repo.setInventoryItem({ id: 'mut_bench', player_id: 'mut', itemId: 'bench', quantity: 1 })

    const json = await exportAll(repo, 'mut')

    const repo2 = await freshRepo()
    await importAll(repo2, json, 'mut')

    expect(await repo2.getBalance('mut')).toBe(100)
    expect(await repo2.getQuestsForPlayer('mut')).toHaveLength(1)
    expect(await repo2.getBooks('mut')).toHaveLength(1)
    expect(await repo2.getInventory('mut')).toHaveLength(1)

    const s = await repo2.getSettings('mut')
    expect(s?.weeklyGoal).toBe(5)
    expect(s?.libraryDifficulty).toBe('hard')
  })

  it('import throws on unsupported version', async () => {
    const repo = await freshRepo()
    const badJson = JSON.stringify({ version: 99, player_id: 'mut', exported_at: '', quests: [], books: [], wallet: [], buildings: [], inventory: [], settings: undefined })
    await expect(importAll(repo, badJson, 'mut')).rejects.toThrow('Unsupported export version')
  })

  it('import replaces existing data (clear then restore)', async () => {
    const repo = await freshRepo()
    await repo.initPlayer('mut')

    // Export the pristine state
    const json = await exportAll(repo, 'mut')

    // Add more data after export
    await repo.addQuestRow(makeQuest({ id: 'q_extra' }))
    await repo.addWalletTx({ id: 'tx_extra', player_id: 'mut', amount: 50, reason: 'quest', ref: 'q_extra', done_at: new Date().toISOString(), game_day: '2026-12-20' })

    // Import original state → extra data should be gone
    await importAll(repo, json, 'mut')

    expect(await repo.getQuestsForPlayer('mut')).toHaveLength(0)   // no quests in original export
    expect(await repo.getBalance('mut')).toBe(100)                  // just the initial coins
  })
})

describe('import safety', () => {
  it('a broken file leaves current data untouched', async () => {
    const repo = await freshRepo()
    await repo.initPlayer('mut')
    await repo.addQuestRow(makeQuest({ id: 'keep' }))
    const good = JSON.parse(await exportAll(repo, 'mut'))
    for (const bad of [
      'not json', '[]',
      JSON.stringify({ ...good, books: undefined }),
      JSON.stringify({ ...good, settings: undefined }),
      JSON.stringify({ ...good, wallet: [] }),
      JSON.stringify({ ...good, player_id: 'someone' }),
      JSON.stringify({ ...good, quests: [{ id: 'x', player_id: 'mut' }] }),
    ]) {
      await expect(importAll(repo, bad, 'mut')).rejects.toThrow()
    }
    expect(await repo.getBalance('mut')).toBe(100)
    expect(await repo.getQuestsForPlayer('mut')).toHaveLength(1)
  })

  it('still reads version 1 files, and round-trips the version 2 stores', async () => {
    const repo = await freshRepo()
    await repo.initPlayer('mut')
    await repo.commit({
      photos: [{ id: 'q1', player_id: 'mut', data_url: 'data:image/jpeg;base64,AA==' }],
      dailyPicks: [{ id: 'mut_2026-12-19', player_id: 'mut', game_day: '2026-12-19', picks: [] }],
      boxes: [{ id: 'mut_2026-12-14', player_id: 'mut', week_start: '2026-12-14', opened_at: null, reward: null }],
    })
    const json = await exportAll(repo, 'mut')
    const repo2 = await freshRepo()
    await importAll(repo2, json, 'mut')
    expect(await repo2.getPhotos('mut')).toHaveLength(1)
    expect(await repo2.getBoxes('mut')).toHaveLength(1)
    expect(await repo2.getDailyPicks('mut', '2026-12-19')).toBeDefined()

    const { photos: _p, dailyPicks: _d, quizAttempts: _q, boxes: _b, ...v1 } = JSON.parse(json)
    await importAll(repo2, JSON.stringify({ ...v1, version: 1 }), 'mut')
    expect(await repo2.getBalance('mut')).toBe(100)
    expect(await repo2.getPhotos('mut')).toHaveLength(0)
  })
})
