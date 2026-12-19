import { openFloatingIslandDB } from './db'
import type {
  FloatingIslandIDB,
  QuestRow,
  BookRow,
  WalletTxRow,
  BuildingRow,
  InventoryRow,
  SettingsRow,
} from './db'
import { ECONOMY } from '../config/economy'
import { BUILDINGS } from '../data/buildings'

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
  async initPlayer(playerId: string): Promise<void> {
    if (await this.isPlayerInitialized(playerId)) return

    const now = new Date().toISOString()
    const gameDay = now.slice(0, 10)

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
    await Promise.all([
      this.db.getAllKeysFromIndex('quests',    'by-player', playerId).then(ks => Promise.all(ks.map(k => this.db.delete('quests',    k)))),
      this.db.getAllKeysFromIndex('books',     'by-player', playerId).then(ks => Promise.all(ks.map(k => this.db.delete('books',     k)))),
      this.db.getAllKeysFromIndex('wallet',    'by-player', playerId).then(ks => Promise.all(ks.map(k => this.db.delete('wallet',    k)))),
      this.db.getAllKeysFromIndex('buildings', 'by-player', playerId).then(ks => Promise.all(ks.map(k => this.db.delete('buildings', k)))),
      this.db.getAllKeysFromIndex('inventory', 'by-player', playerId).then(ks => Promise.all(ks.map(k => this.db.delete('inventory', k)))),
      this.db.delete('settings', playerId),
    ])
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
