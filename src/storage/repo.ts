import { openFloatingIslandDB, PHASE2_STORES } from './db'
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
  BuildingTierRow,
  EggRow,
  AnimalRow,
  CompanionRow,
  EggProgressRow,
  DrugCardRow,
  LanguageTrackRow,
} from './db'
import { ECONOMY } from '../config/economy'
import { BUILDINGS } from '../data/buildings'
import { getGameDay, toLocalIso } from '../engine/time'

const STORE_NAMES = [
  'quests', 'books', 'wallet', 'buildings', 'inventory', 'settings',
  'photos', 'dailyPicks', 'quizAttempts', 'boxes', ...PHASE2_STORES,
] as const

export interface Phase2Rows {
  buildingTiers: BuildingTierRow[]
  eggs: EggRow[]
  animals: AnimalRow[]
  companion: CompanionRow[]
  eggProgress: EggProgressRow[]
  drugCards: DrugCardRow[]
  languageTrack: LanguageTrackRow[]
}

export type Writes = { [K in (typeof STORE_NAMES)[number]]?: FloatingIslandDB[K]['value'][] }

function uid(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
}

/** Errors browsers raise when the database connection itself has gone away. */
const CONNECTION_ERRORS = ['InvalidStateError', 'UnknownError', 'AbortError', 'TransactionInactiveError']

function isConnectionError(error: unknown): boolean {
  return CONNECTION_ERRORS.includes((error as { name?: string } | null)?.name ?? '')
}

export class StorageRepo {
  private reopening: Promise<void> | null = null

  constructor(
    private db: FloatingIslandIDB,
    private readonly open: () => Promise<FloatingIslandIDB>,
  ) {}

  /**
   * Runs one database action. iOS Safari can drop the connection while the app is in the
   * background, and every later call then fails, so reconnect and try once more.
   * Actions must write rows with fixed ids, so that running one twice changes nothing.
   */
  private async use<T>(action: (db: FloatingIslandIDB) => Promise<T>): Promise<T> {
    const db = this.db
    try {
      return await action(db)
    } catch (error) {
      if (!isConnectionError(error)) throw error
      if (this.db === db) await this.reopen()
      return action(this.db)
    }
  }

  /** Calls that fail together share one new connection. */
  private reopen(): Promise<void> {
    this.reopening ??= (async () => {
      this.db.close()
      this.db = await this.open()
    })().finally(() => { this.reopening = null })
    return this.reopening
  }

  // --- Player initialisation ---

  async isPlayerInitialized(playerId: string): Promise<boolean> {
    const txs = await this.use(db => db.getAllFromIndex('wallet', 'by-player', playerId))
    return txs.some(t => t.reason === 'initial')
  }

  /** First-time setup: 100 coins, default settings, library at level 1. No-op if already done. */
  async initPlayer(playerId: string, date = new Date()): Promise<void> {
    if (await this.isPlayerInitialized(playerId)) return

    const now = toLocalIso(date)
    const gameDay = getGameDay(date)

    await this.commit({
      wallet: [{
        id: uid('tx'),
        player_id: playerId,
        amount: ECONOMY.startingCoins,
        reason: 'initial',
        ref: 'game_start',
        done_at: now,
        game_day: gameDay,
      }],
      settings: [{
        id: playerId,
        player_id: playerId,
        weeklyGoal: ECONOMY.weeklyGoalDefault,
        libraryDifficulty: 'hard',
        weeklyGoalClaimedWeek: '',
      }],
      buildings: BUILDINGS.filter(b => b.starter).map(building => ({
        id: `${playerId}_${building.id}`,
        player_id: playerId,
        buildingId: building.id,
        level: 1,
        difficulty: 'hard',
        questDays: [],
      })),
    })
  }

  // --- Quests ---

  async addQuestRow(quest: QuestRow): Promise<void> {
    await this.use(db => db.put('quests', quest))
  }

  async getQuestsForPlayer(playerId: string): Promise<QuestRow[]> {
    return this.use(db => db.getAllFromIndex('quests', 'by-player', playerId))
  }

  async getQuestsForDay(playerId: string, gameDay: string): Promise<QuestRow[]> {
    const all = await this.getQuestsForPlayer(playerId)
    return all.filter(q => q.game_day === gameDay)
  }

  // --- Books ---

  async saveBook(book: BookRow): Promise<void> {
    await this.use(db => db.put('books', book))
  }

  async getBook(id: string): Promise<BookRow | undefined> {
    return this.use(db => db.get('books', id))
  }

  async getBooks(playerId: string): Promise<BookRow[]> {
    return this.use(db => db.getAllFromIndex('books', 'by-player', playerId))
  }

  // --- Wallet ---

  async addWalletTx(tx: WalletTxRow): Promise<void> {
    await this.use(db => db.put('wallet', tx))
  }

  async getBalance(playerId: string): Promise<number> {
    const txs = await this.use(db => db.getAllFromIndex('wallet', 'by-player', playerId))
    return txs.reduce((sum, t) => sum + t.amount, 0)
  }

  async getWalletHistory(playerId: string): Promise<WalletTxRow[]> {
    return this.use(db => db.getAllFromIndex('wallet', 'by-player', playerId))
  }

  /** Coins earned from quests on a specific game day (for daily cap calculation). */
  async getQuestCoinsForDay(playerId: string, gameDay: string): Promise<number> {
    const all = await this.use(db => db.getAllFromIndex('wallet', 'by-gameDay', gameDay))
    return all
      .filter(t => t.player_id === playerId && t.reason === 'quest' && t.amount > 0)
      .reduce((sum, t) => sum + t.amount, 0)
  }

  // --- Buildings ---

  async saveBuilding(building: BuildingRow): Promise<void> {
    await this.use(db => db.put('buildings', building))
  }

  async getBuilding(playerId: string, buildingId: string): Promise<BuildingRow | undefined> {
    return this.use(db => db.get('buildings', `${playerId}_${buildingId}`))
  }

  async getBuildings(playerId: string): Promise<BuildingRow[]> {
    return this.use(db => db.getAllFromIndex('buildings', 'by-player', playerId))
  }

  // --- Inventory ---

  async setInventoryItem(item: InventoryRow): Promise<void> {
    await this.use(db => db.put('inventory', item))
  }

  async getInventory(playerId: string): Promise<InventoryRow[]> {
    return this.use(db => db.getAllFromIndex('inventory', 'by-player', playerId))
  }

  // --- Settings ---

  async getSettings(playerId: string): Promise<SettingsRow | undefined> {
    return this.use(db => db.get('settings', playerId))
  }

  async saveSettings(settings: SettingsRow): Promise<void> {
    await this.use(db => db.put('settings', settings))
  }

  async deleteDrugCard(id: string): Promise<void> {
    await this.use(db => db.delete('drugCards', id))
  }

  // --- Clear (used before import) ---

  async clearPlayerData(playerId: string): Promise<void> {
    await this.replacePlayerData(playerId, {})
  }

  // --- Multi-store writes ---

  /** Writes rows to several stores in one transaction: all of them are saved, or none. */
  commit(writes: Writes): Promise<void> {
    return this.use(db => this.commitTo(db, writes))
  }

  private async commitTo(db: FloatingIslandIDB, writes: Writes): Promise<void> {
    const names = STORE_NAMES.filter(name => writes[name]?.length)
    if (names.length === 0) return
    const tx = db.transaction(names, 'readwrite')
    const puts = names.flatMap(name => {
      const store = tx.objectStore(name) as unknown as { put(row: unknown): Promise<unknown> }
      return writes[name]!.map(row => store.put(row))
    })
    await Promise.all([...puts, tx.done])
  }

  /** Swaps all of a player's data in one transaction, so a failed import keeps the old data. */
  replacePlayerData(playerId: string, writes: Writes): Promise<void> {
    return this.use(db => this.replaceIn(db, playerId, writes))
  }

  private async replaceIn(db: FloatingIslandIDB, playerId: string, writes: Writes): Promise<void> {
    const names = STORE_NAMES.filter(name => db.objectStoreNames.contains(name))
    const tx = db.transaction(names, 'readwrite')
    const work: Promise<unknown>[] = [tx.done]
    for (const name of names) {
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
    return this.use(db => db.getAllFromIndex('photos', 'by-player', playerId))
  }

  async getDailyPicks(playerId: string, gameDay: string): Promise<DailyPicksRow | undefined> {
    return this.use(db => db.get('dailyPicks', `${playerId}_${gameDay}`))
  }

  async getAllDailyPicks(playerId: string): Promise<DailyPicksRow[]> {
    return this.use(db => db.getAllFromIndex('dailyPicks', 'by-player', playerId))
  }

  async getQuizAttempts(playerId: string): Promise<QuizAttemptRow[]> {
    return this.use(db => db.getAllFromIndex('quizAttempts', 'by-player', playerId))
  }

  async getBoxes(playerId: string): Promise<BoxRow[]> {
    return this.use(db => db.getAllFromIndex('boxes', 'by-player', playerId))
  }

  // --- Phase 2 ---

  /** True when the database has the phase 2 stores, whether or not the switch is on now. */
  hasPhase2Stores(): boolean {
    return this.db.objectStoreNames.contains('eggs')
  }

  async getPhase2(playerId: string): Promise<Phase2Rows> {
    const lists = await Promise.all(PHASE2_STORES.map(name =>
      this.use(db => db.getAllFromIndex(name, 'by-player', playerId))))
    return Object.fromEntries(PHASE2_STORES.map((name, i) => [name, lists[i]])) as unknown as Phase2Rows
  }

  /** Drops the connection. The next call opens a new one. */
  close(): void {
    this.db.close()
  }
}

export async function createRepo(dbName?: string, phase2 = false): Promise<StorageRepo> {
  const open = () => openFloatingIslandDB(dbName, phase2)
  return new StorageRepo(await open(), open)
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
