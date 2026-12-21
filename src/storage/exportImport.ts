import { STARTER_ANIMAL_ID } from '../data/animals'
import { PHASE2_STORES } from './db'
import type { Phase2Rows, StorageRepo } from './repo'
import type {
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
} from './db'

export interface ExportData extends Partial<Phase2Rows> {
  version: 1 | 2 | 3
  player_id: string
  exported_at: string
  quests: QuestRow[]
  books: BookRow[]
  wallet: WalletTxRow[]
  buildings: BuildingRow[]
  inventory: InventoryRow[]
  settings: SettingsRow | undefined
  // Added in version 2
  photos: PhotoRow[]
  dailyPicks: DailyPicksRow[]
  quizAttempts: QuizAttemptRow[]
  boxes: BoxRow[]
}

/** Serialises all player data to a JSON string. */
export async function exportAll(repo: StorageRepo, playerId: string): Promise<string> {
  const [quests, books, wallet, buildings, inventory, settings, photos, dailyPicks, quizAttempts, boxes] = await Promise.all([
    repo.getQuestsForPlayer(playerId),
    repo.getBooks(playerId),
    repo.getWalletHistory(playerId),
    repo.getBuildings(playerId),
    repo.getInventory(playerId),
    repo.getSettings(playerId),
    repo.getPhotos(playerId),
    repo.getAllDailyPicks(playerId),
    repo.getQuizAttempts(playerId),
    repo.getBoxes(playerId),
  ])

  // Version 3 is written whenever phase 2 data may exist, so a backup never leaves it out.
  const phase2 = repo.hasPhase2Stores() ? await repo.getPhase2(playerId) : null
  const data: ExportData = {
    version: phase2 ? 3 : 2,
    player_id: playerId,
    exported_at: new Date().toISOString(),
    quests,
    books,
    wallet,
    buildings,
    inventory,
    settings,
    photos,
    dailyPicks,
    quizAttempts,
    boxes,
    ...phase2,
  }

  return JSON.stringify(data, null, 2)
}

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

/** Checks the parts of an export the game cannot run without. Throws before any data is touched. */
export function parseExport(json: string, playerId: string, allowPhase2 = false): ExportData {
  const data: unknown = JSON.parse(json)
  if (!isObject(data)) throw new Error('Not an export file')
  if (data.version !== 1 && data.version !== 2 && !(allowPhase2 && data.version === 3)) {
    throw new Error(`Unsupported export version: ${String(data.version)}`)
  }
  if (data.player_id !== playerId) throw new Error('Export belongs to another player')

  const rows = (name: string, optional = false): Record<string, unknown>[] => {
    const list = data[name] ?? (optional ? [] : undefined)
    if (!Array.isArray(list)) throw new Error(`Missing list: ${name}`)
    for (const row of list) {
      if (!isObject(row) || typeof row.id !== 'string' || row.player_id !== playerId) {
        throw new Error(`Bad row in ${name}`)
      }
    }
    return list
  }
  const need = (ok: boolean, what: string) => { if (!ok) throw new Error(`Bad data: ${what}`) }
  const isCount = (v: unknown) => Number.isInteger(v) && (v as number) >= 0
  const isDifficulty = (v: unknown) => v === 'hard' || v === 'medium' || v === 'easy'

  const wallet = rows('wallet')
  need(wallet.every(t => Number.isInteger(t.amount) && typeof t.game_day === 'string'), 'wallet')
  need(wallet.some(t => t.reason === 'initial'), 'wallet start')
  const quests = rows('quests')
  need(quests.every(q =>
    ['tiny', 'small', 'mid', 'big'].includes(q.size as string) &&
    isCount(q.coins) && typeof q.game_day === 'string'), 'quests')
  const books = rows('books')
  need(books.every(b => typeof b.title === 'string' && isCount(b.totalPages) && isCount(b.lastReadPage)), 'books')
  const buildings = rows('buildings')
  need(buildings.length > 0 && buildings.every(b =>
    [1, 2, 3].includes(b.level as number) && Array.isArray(b.questDays)), 'buildings')
  const inventory = rows('inventory')
  need(inventory.every(i => typeof i.itemId === 'string' && isCount(i.quantity)), 'inventory')
  const settings = data.settings
  need(isObject(settings) && settings.id === playerId && isCount(settings.weeklyGoal) &&
    isDifficulty(settings.libraryDifficulty), 'settings')
  const dailyPicks = rows('dailyPicks', true)
  need(dailyPicks.every(d => Array.isArray(d.picks)), 'dailyPicks')

  const phase2 = data.version === 3
    ? Object.fromEntries(PHASE2_STORES.map(name => [name, rows(name)]))
    : {}

  return {
    ...data, ...phase2, wallet, quests, books, buildings, inventory, dailyPicks,
    photos: rows('photos', true),
    quizAttempts: rows('quizAttempts', true),
    boxes: rows('boxes', true),
  } as unknown as ExportData
}

/** What is on this device but not in the file, so importing would remove it. */
export interface ImportLosses {
  quests: number
  books: number
  buildings: number
  animals: number
  eggs: number
  drugCards: number
}

/** Reads the file and compares it with the device. Throws if the file cannot be used. Changes nothing. */
export async function importLosses(repo: StorageRepo, json: string, playerId: string): Promise<ImportLosses> {
  const data = parseExport(json, playerId, repo.hasPhase2Stores())
  const missing = (here: readonly { id: string }[], inFile: readonly { id: string }[] = []) => {
    const ids = new Set(inFile.map(row => row.id))
    return here.filter(row => !ids.has(row.id)).length
  }
  const [quests, books, buildings] = await Promise.all([
    repo.getQuestsForPlayer(playerId), repo.getBooks(playerId), repo.getBuildings(playerId),
  ])
  const phase2 = repo.hasPhase2Stores() ? await repo.getPhase2(playerId) : null
  return {
    quests: missing(quests, data.quests),
    books: missing(books, data.books),
    buildings: missing(buildings, data.buildings),
    // The game gives the first animal again after any import.
    animals: missing(phase2?.animals.filter(a => a.animal_id !== STARTER_ANIMAL_ID) ?? [], data.animals),
    eggs: missing(phase2?.eggs.filter(e => e.opened_at === null) ?? [], data.eggs),
    drugCards: missing(phase2?.drugCards ?? [], data.drugCards),
  }
}

/**
 * Replaces all player data with the contents of a JSON export.
 * The file is validated first and the swap is one transaction: a bad file changes nothing.
 * Caller must ask for user confirmation before calling this.
 */
export async function importAll(
  repo: StorageRepo,
  json: string,
  playerId: string,
): Promise<void> {
  const data = parseExport(json, playerId, repo.hasPhase2Stores())
  await repo.replacePlayerData(playerId, {
    quests: data.quests,
    books: data.books,
    wallet: data.wallet,
    buildings: data.buildings,
    inventory: data.inventory,
    settings: data.settings ? [data.settings] : [],
    photos: data.photos,
    dailyPicks: data.dailyPicks,
    quizAttempts: data.quizAttempts,
    boxes: data.boxes,
    ...Object.fromEntries(PHASE2_STORES.map(name => [name, data[name]])),
  })
}

/**
 * Triggers a file download in the browser.
 * Must be called from a user-interaction handler (required by iOS Safari).
 */
export function downloadJSON(json: string, filename: string): void {
  const blob = new Blob([json], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  // Safari may still be reading the blob when click() returns
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
