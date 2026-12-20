import { openFloatingIslandDB } from './db'
import type {
  FloatingIslandIDB,
  QuestRow,
  BookRow,
  WalletTxRow,
  BuildingRow,
  InventoryRow,
  SettingsRow,
  PhotoRow,
  DailyPicksRow,
  QuizAttemptRow,
  BoxRow,
  FloatingIslandDB,
} from './db'
import { ECONOMY } from '../config/economy'
import { BUILDINGS } from '../data/buildings'
import { getGameDay, toLocalIso } from '../engine/time'

const STORE_NAMES = [
  'quests', 'books', 'wallet', 'buildings', 'inventory', 'settings',
  'photos', 'dailyPicks', 'quizAttempts', 'boxes',
] as const

export type Writes = { [K in (typeof STORE_NAMES)[number]]?: FloatingIslandDB[K]['value'][] }

function uid(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
}

export class StorageRepo {
  constructor(private readonly db: FloatingIslandIDB) {}

  // --- Player initialisation ---

  async isPlayerInitialized(playerId: string): Promise<boolean> {
    const txs = await this.db.getAllFromIndex('wallet', 'by-player', playerId)
    return txs.some(t => t.reason === 'initial')
  }

  /** First-time setup: 100 coins, default settings, library at level 1. No-op if already done. */
  async initPlayer(playerId: string, date = new Date()): Promise<void> {
    if (await this.isPlayerInitialized(playerId)) return

    const now = toLocalIso(date)
    const gameDay = getGameDay(date)

    const idbTx = this.db.transaction(['wallet', 'settings', 'buildings'], 'readwrite')

    await idbTx.objectStore('wallet').put({
      id: uid('tx'),
      player_id: playerId,
      amount: ECONOMY.startingCoins,
      reason: 'initial',
      ref: 'game_start',
      done_at: now,
      game_day: gameDay,
    } satisfies WalletTxRow)

    await idbTx.objectStore('settings').put({
      id: playerId,
      player_id: playerId,
      weeklyGoal: ECONOMY.weeklyGoalDefault,
      libraryDifficulty: 'hard',
      weeklyGoalClaimedWeek: '',
    } satisfies SettingsRow)

    for (const building of BUILDINGS) {
      await idbTx.objectStore('buildings').put({
        id: `${playerId}_${building.id}`,
        player_id: playerId,
        buildingId: building.id,
        level: 1,
        difficulty: 'hard',
        questDays: [],
      } satisfies BuildingRow)
    }

    await idbTx.done
  }

  // --- Quests ---

  async addQuestRow(quest: QuestRow): Promise<void> {
    await this.db.put('quests', quest)
  }

  async getQuestsForPlayer(playerId: string): Promise<QuestRow[]> {
    return this.db.getAllFromIndex('quests', 'by-player', playerId)
  }

  async getQuestsForDay(playerId: string, gameDay: string): Promise<QuestRow[]> {
    const all = await this.getQuestsForPlayer(playerId)
    return all.filter(q => q.game_day === gameDay)
  }

  // --- Books ---

  async saveBook(book: BookRow): Promise<void> {
    await this.db.put('books', book)
  }

  async getBook(id: string): Promise<BookRow | undefined> {
    return this.db.get('books', id)
  }

  async getBooks(playerId: string): Promise<BookRow[]> {
    return this.db.getAllFromIndex('books', 'by-player', playerId)
  }

  // --- Wallet ---

  async addWalletTx(tx: WalletTxRow): Promise<void> {
    await this.db.put('wallet', tx)
  }

  async getBalance(playerId: string): Promise<number> {
    const txs = await this.db.getAllFromIndex('wallet', 'by-player', playerId)
    return txs.reduce((sum, t) => sum + t.amount, 0)
  }

  async getWalletHistory(playerId: string): Promise<WalletTxRow[]> {
    return this.db.getAllFromIndex('wallet', 'by-player', playerId)
  }

  /** Coins earned from quests on a specific game day (for daily cap calculation). */
  async getQuestCoinsForDay(playerId: string, gameDay: string): Promise<number> {
    const all = await this.db.getAllFromIndex('wallet', 'by-gameDay', gameDay)
    return all
      .filter(t => t.player_id === playerId && t.reason === 'quest' && t.amount > 0)
      .reduce((sum, t) => sum + t.amount, 0)
  }

  // --- Buildings ---

  async saveBuilding(building: BuildingRow): Promise<void> {
    await this.db.put('buildings', building)
  }

  async getBuilding(playerId: string, buildingId: string): Promise<BuildingRow | undefined> {
    return this.db.get('buildings', `${playerId}_${buildingId}`)
  }

  async getBuildings(playerId: string): Promise<BuildingRow[]> {
    return this.db.getAllFromIndex('buildings', 'by-player', playerId)
  }

  // --- Inventory ---

  async setInventoryItem(item: InventoryRow): Promise<void> {
    await this.db.put('inventory', item)
  }

  async getInventory(playerId: string): Promise<InventoryRow[]> {
    return this.db.getAllFromIndex('inventory', 'by-player', playerId)
  }

  // --- Settings ---

  async getSettings(playerId: string): Promise<SettingsRow | undefined> {
    return this.db.get('settings', playerId)
  }

  async saveSettings(settings: SettingsRow): Promise<void> {
    await this.db.put('settings', settings)
  }

  // --- Clear (used before import) ---

  async clearPlayerData(playerId: string): Promise<void> {
    await this.replacePlayerData(playerId, {})
  }

  // --- Multi-store writes ---

  /** Writes rows to several stores in one transaction: all of them are saved, or none. */
  async commit(writes: Writes): Promise<void> {
    const names = STORE_NAMES.filter(name => writes[name]?.length)
    if (names.length === 0) return
    const tx = this.db.transaction(names, 'readwrite')
    const puts = names.flatMap(name => {
      const store = tx.objectStore(name) as unknown as { put(row: unknown): Promise<unknown> }
      return writes[name]!.map(row => store.put(row))
    })
    await Promise.all([...puts, tx.done])
  }

  /** Swaps all of a player's data in one transaction, so a failed import keeps the old data. */
  async replacePlayerData(playerId: string, writes: Writes): Promise<void> {
    const tx = this.db.transaction(STORE_NAMES, 'readwrite')
    const work: Promise<unknown>[] = [tx.done]
    for (const name of STORE_NAMES) {
      const store = tx.objectStore(name) as unknown as {
        put(row: unknown): Promise<unknown>
        delete(key: string): Promise<void>
        index(name: 'by-player'): { getAllKeys(key: string): Promise<string[]> }
      }
      work.push((async () => {
        const keys = name === 'settings' ? [playerId] : await store.index('by-player').getAllKeys(playerId)
        await Promise.all(keys.map(key => store.delete(key)))
        await Promise.all((writes[name] ?? []).map(row => store.put(row)))
      })())
    }
    await Promise.all(work)
  }

  // --- Photos, daily picks, quiz attempts, boxes ---

  async getPhotos(playerId: string): Promise<PhotoRow[]> {
    return this.db.getAllFromIndex('photos', 'by-player', playerId)
  }

  async getDailyPicks(playerId: string, gameDay: string): Promise<DailyPicksRow | undefined> {
    return this.db.get('dailyPicks', `${playerId}_${gameDay}`)
  }

  async getAllDailyPicks(playerId: string): Promise<DailyPicksRow[]> {
    return this.db.getAllFromIndex('dailyPicks', 'by-player', playerId)
  }

  async getQuizAttempts(playerId: string): Promise<QuizAttemptRow[]> {
    return this.db.getAllFromIndex('quizAttempts', 'by-player', playerId)
  }

  async getBoxes(playerId: string): Promise<BoxRow[]> {
    return this.db.getAllFromIndex('boxes', 'by-player', playerId)
  }

  close(): void {
    this.db.close()
  }
}

export async function createRepo(dbName?: string): Promise<StorageRepo> {
  const db = await openFloatingIslandDB(dbName)
  return new StorageRepo(db)
}

/** Requests persistent storage (survives browser data-clearing on iOS Safari 15.4+). */
export async function persistStorage(): Promise<boolean> {
  if (typeof navigator === 'undefined') return false
  try {
    return await navigator.storage.persist()
  } catch {
    return false
  }
}
