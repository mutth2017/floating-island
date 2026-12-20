import { openDB, DBSchema, type IDBPDatabase } from 'idb'
import type { QuestSize, EvidenceType, Difficulty, BuildingLevel } from '../engine/types'

export const DB_VERSION = 2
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
}

export interface WalletTxRow {
  id: string
  player_id: string
  amount: number          // positive = earn, negative = spend
  reason: 'initial' | 'quest' | 'weekly_reward' | 'box_reward' | 'shop_purchase' | 'upgrade'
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
}

export type FloatingIslandIDB = IDBPDatabase<FloatingIslandDB>

export function openFloatingIslandDB(dbName = 'floating-island'): Promise<FloatingIslandIDB> {
  return openDB<FloatingIslandDB>(dbName, DB_VERSION, {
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
    },
  })
}
