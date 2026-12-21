import { openDB, DBSchema, type IDBPDatabase } from 'idb'
import type { AnimalRank } from '../data/animals'
import type { QuestSize, EvidenceType, Difficulty, BuildingLevel } from '../engine/types'

export const DB_VERSION = 2
/** Adds the phase 2 stores. Only opened when the phase 2 switch is on. */
export const DB_VERSION_PHASE2 = 3
export const DEFAULT_PLAYER = 'mut'

// --- Row types (SPEC field names are kept exactly for Cypher OS compatibility) ---

export interface QuestRow {
  id: string
  player_id: string
  title: string
  area: string
  size: QuestSize
  evidence_type: EvidenceType
  evidence_value: string
  done_at: string         // ISO 8601
  game_day: string        // "YYYY-MM-DD" derived at save time (not in SPEC, added for queries)
  coins: number
  source: 'game'
  // Extra columns (not in SPEC, optional so older rows and exports stay valid)
  quest_id?: string       // QuestDef id, used for same-quest halving
  book_id?: string
  start_page?: number
  end_page?: number
  summary?: string[]
  language?: Language     // phase 2, harbor quests
}

export interface PhotoRow {
  id: string              // quest row id
  player_id: string
  data_url: string        // JPEG <= 200 KB before base64
}

export interface DailyPick {
  id: string
  questId: string
  /** Quest row id once submitted */
  doneQuestRowId: string | null
}

export interface DailyPicksRow {
  id: string              // `${player_id}_${game_day}`
  player_id: string
  game_day: string
  picks: DailyPick[]
}

export interface QuizAttemptRow {
  id: string
  player_id: string
  buildingId: string
  book_id: string
  week_start: string
  score: number
  total: number
  passed: boolean
  done_at: string
}

export interface BoxRow {
  id: string              // `${player_id}_${week_start}` — one per week by construction
  player_id: string
  week_start: string
  opened_at: string | null
  /** Set when opened: a decoration id, or 'coins' */
  reward: string | null
}

export interface BookRow {
  id: string
  player_id: string
  title: string
  totalPages: number
  lastReadPage: number    // 0 = never read
  building_id?: string    // phase 2; missing = library
}

export interface WalletTxRow {
  id: string
  player_id: string
  amount: number          // positive = earn, negative = spend
  reason: 'initial' | 'quest' | 'weekly_reward' | 'box_reward' | 'shop_purchase' | 'upgrade' | 'build'
  ref: string             // questId / 'library_lv2' / itemId / 'game_start'
  done_at: string
  game_day: string
}

export interface BuildingRow {
  id: string              // `${player_id}_${buildingId}`
  player_id: string
  buildingId: string
  level: BuildingLevel
  difficulty: Difficulty
  questDays: string[]     // unique game-day strings with ≥1 quest for this building
  // Phase 2; missing on the phase 1 library, which counts as a free building
  built_at?: string
  price_paid?: number     // 0 = free
}

// --- Phase 2 rows ---

export type Language = 'en' | 'zh'

export interface BuildingTierRow {
  id: string              // `${player_id}_${building_id}`
  player_id: string
  building_id: string
  tier: Difficulty
}

export interface EggRow {
  id: string
  player_id: string
  type: 'building' | 'golden'
  source_building: string | null
  earned_at: string
  opened_at: string | null
  rank: AnimalRank | null
  animal_id: string | null
  /** Eggs in a row without B or better, just before this one was opened */
  pity_counter: number | null
}

export interface AnimalRow {
  id: string              // `${player_id}_${animal_id}`
  player_id: string
  animal_id: string
  rank: AnimalRank
  count: number
  affection: number
  obtained_at: string
}

export interface CompanionRow {
  id: string              // player_id
  player_id: string
  animal_id: string
}

export interface EggProgressRow {
  id: string              // `${player_id}_${source}`
  player_id: string
  /** A building id, 'golden' or 'pity' */
  source: string
  /** Building: quest days counted so far. Golden: weekly goals counted so far. Pity: current counter. */
  counted: number
}

export interface DrugCardRow {
  id: string
  player_id: string
  name: string
  group: string
  indication: string
  side_effect: string
  created_at: string
}

export interface LanguageTrackRow {
  id: string              // player_id
  player_id: string
  /** Last language chosen */
  language: Language
  /** Monday of the week Chinese was started; null = not yet */
  zh_start_week: string | null
}

export interface InventoryRow {
  id: string              // `${player_id}_${itemId}`
  player_id: string
  itemId: string
  quantity: number
}

export interface SettingsRow {
  id: string              // player_id (used as keyPath)
  player_id: string
  weeklyGoal: number
  libraryDifficulty: Difficulty
  weeklyGoalClaimedWeek: string  // weekStart of last claimed week; '' = never
  lastBackupDay?: string  // game day of the last export; missing = never
}

// --- Schema ---

export interface FloatingIslandDB extends DBSchema {
  quests: {
    key: string
    value: QuestRow
    indexes: { 'by-player': string; 'by-gameDay': string }
  }
  books: {
    key: string
    value: BookRow
    indexes: { 'by-player': string }
  }
  wallet: {
    key: string
    value: WalletTxRow
    indexes: { 'by-player': string; 'by-gameDay': string }
  }
  buildings: {
    key: string
    value: BuildingRow
    indexes: { 'by-player': string }
  }
  inventory: {
    key: string
    value: InventoryRow
    indexes: { 'by-player': string }
  }
  settings: {
    key: string
    value: SettingsRow
  }
  photos: {
    key: string
    value: PhotoRow
    indexes: { 'by-player': string }
  }
  dailyPicks: {
    key: string
    value: DailyPicksRow
    indexes: { 'by-player': string }
  }
  quizAttempts: {
    key: string
    value: QuizAttemptRow
    indexes: { 'by-player': string }
  }
  boxes: {
    key: string
    value: BoxRow
    indexes: { 'by-player': string }
  }
  buildingTiers: {
    key: string
    value: BuildingTierRow
    indexes: { 'by-player': string }
  }
  eggs: {
    key: string
    value: EggRow
    indexes: { 'by-player': string }
  }
  animals: {
    key: string
    value: AnimalRow
    indexes: { 'by-player': string }
  }
  companion: {
    key: string
    value: CompanionRow
    indexes: { 'by-player': string }
  }
  eggProgress: {
    key: string
    value: EggProgressRow
    indexes: { 'by-player': string }
  }
  drugCards: {
    key: string
    value: DrugCardRow
    indexes: { 'by-player': string }
  }
  languageTrack: {
    key: string
    value: LanguageTrackRow
    indexes: { 'by-player': string }
  }
}

export type FloatingIslandIDB = IDBPDatabase<FloatingIslandDB>

export const PHASE2_STORES = [
  'buildingTiers', 'eggs', 'animals', 'companion', 'eggProgress', 'drugCards', 'languageTrack',
] as const

/**
 * With phase 2 off the database stays exactly as phase 1 made it. If phase 2 was used before,
 * the newer database is opened as it is: its extra stores are kept and ignored.
 */
export async function openFloatingIslandDB(dbName = 'floating-island', phase2 = false): Promise<FloatingIslandIDB> {
  if (phase2) return openVersion(dbName, DB_VERSION_PHASE2)
  try {
    return await openVersion(dbName, DB_VERSION)
  } catch (error) {
    if ((error as Error).name !== 'VersionError') throw error
    return openDB<FloatingIslandDB>(dbName)
  }
}

function openVersion(dbName: string, version: number): Promise<FloatingIslandIDB> {
  return openDB<FloatingIslandDB>(dbName, version, {
    // Let another tab upgrade. This one reconnects on its next call.
    blocking(_current, _blocked, event) {
      (event.target as IDBDatabase).close()
    },
    upgrade(db, oldVersion) {
      if (oldVersion < 1) {
        const quests = db.createObjectStore('quests', { keyPath: 'id' })
        quests.createIndex('by-player', 'player_id')
        quests.createIndex('by-gameDay', 'game_day')

        const books = db.createObjectStore('books', { keyPath: 'id' })
        books.createIndex('by-player', 'player_id')

        const wallet = db.createObjectStore('wallet', { keyPath: 'id' })
        wallet.createIndex('by-player', 'player_id')
        wallet.createIndex('by-gameDay', 'game_day')

        const buildings = db.createObjectStore('buildings', { keyPath: 'id' })
        buildings.createIndex('by-player', 'player_id')

        const inventory = db.createObjectStore('inventory', { keyPath: 'id' })
        inventory.createIndex('by-player', 'player_id')

        db.createObjectStore('settings', { keyPath: 'id' })
      }
      if (oldVersion < 2) {
        for (const name of ['photos', 'dailyPicks', 'quizAttempts', 'boxes'] as const) {
          db.createObjectStore(name, { keyPath: 'id' }).createIndex('by-player', 'player_id')
        }
      }
      if (oldVersion < 3 && version >= 3) {
        for (const name of PHASE2_STORES) {
          db.createObjectStore(name, { keyPath: 'id' }).createIndex('by-player', 'player_id')
        }
      }
    },
  })
}
