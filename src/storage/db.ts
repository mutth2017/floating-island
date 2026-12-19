import { openDB, DBSchema, type IDBPDatabase } from 'idb'
import type { QuestSize, EvidenceType, Difficulty, BuildingLevel } from '../engine/types'

export const DB_VERSION = 1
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
  reason: 'initial' | 'quest' | 'weekly_reward' | 'shop_purchase' | 'upgrade'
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
      // Future migrations:
      // if (oldVersion < 2) { db.createObjectStore('newStore', ...) }
    },
  })
}
