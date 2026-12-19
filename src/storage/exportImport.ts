import type { StorageRepo } from './repo'
import type {
  QuestRow,
  BookRow,
  WalletTxRow,
  BuildingRow,
  InventoryRow,
  SettingsRow,
} from './db'

export interface ExportData {
  version: 1
  player_id: string
  exported_at: string
  quests: QuestRow[]
  books: BookRow[]
  wallet: WalletTxRow[]
  buildings: BuildingRow[]
  inventory: InventoryRow[]
  settings: SettingsRow | undefined
}

/** Serialises all player data to a JSON string. */
export async function exportAll(repo: StorageRepo, playerId: string): Promise<string> {
  const [quests, books, wallet, buildings, inventory, settings] = await Promise.all([
    repo.getQuestsForPlayer(playerId),
    repo.getBooks(playerId),
    repo.getWalletHistory(playerId),
    repo.getBuildings(playerId),
    repo.getInventory(playerId),
    repo.getSettings(playerId),
  ])

  const data: ExportData = {
    version: 1,
    player_id: playerId,
    exported_at: new Date().toISOString(),
    quests,
    books,
    wallet,
    buildings,
    inventory,
    settings,
  }

  return JSON.stringify(data, null, 2)
}

/**
 * Replaces all player data with the contents of a JSON export.
 * Caller must ask for user confirmation before calling this.
 */
export async function importAll(
  repo: StorageRepo,
  json: string,
  playerId: string,
): Promise<void> {
  const data = JSON.parse(json) as ExportData

  if (data.version !== 1) {
    throw new Error(`Unsupported export version: ${String(data.version)}`)
  }

  await repo.clearPlayerData(playerId)

  for (const quest of data.quests)      await repo.addQuestRow(quest)
  for (const book of data.books)        await repo.saveBook(book)
  for (const tx of data.wallet)         await repo.addWalletTx(tx)
  for (const building of data.buildings) await repo.saveBuilding(building)
  for (const item of data.inventory)    await repo.setInventoryItem(item)
  if (data.settings) await repo.saveSettings(data.settings)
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
  URL.revokeObjectURL(url)
}
