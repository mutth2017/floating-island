import { ANIMALS, STARTER_ANIMAL_ID } from '../data/animals'
import { BUILDING_IDS } from '../data/buildings'
import { toLocalIso } from '../engine/time'
import { defaultTiers } from '../engine/tiers'
import type { SettingsRow } from '../storage/db'
import type { Phase2Rows, Writes } from '../storage/repo'

/**
 * Rows a player needs before phase 2 can start, or null when nothing is missing.
 * Only adds rows: nothing from phase 1 is changed. Ids are fixed, so running it twice is safe.
 */
export function setUpPhase2(playerId: string, rows: Phase2Rows, settings: SettingsRow, now: Date): Writes | null {
  const writes: Writes = {}

  if (!rows.animals.some(a => a.animal_id === STARTER_ANIMAL_ID)) {
    const cat = ANIMALS.find(a => a.id === STARTER_ANIMAL_ID)!
    writes.animals = [{
      id: `${playerId}_${cat.id}`, player_id: playerId, animal_id: cat.id,
      rank: cat.rank, count: 1, affection: 0, obtained_at: toLocalIso(now),
    }]
  }
  if (rows.companion.length === 0) {
    writes.companion = [{ id: playerId, player_id: playerId, animal_id: STARTER_ANIMAL_ID }]
  }
  if (rows.buildingTiers.length < BUILDING_IDS.length) {
    const saved = Object.fromEntries(rows.buildingTiers.map(t => [t.building_id, t.tier]))
    // The difficulty chosen for the library in phase 1 stays.
    const tiers = defaultTiers(BUILDING_IDS, { library: settings.libraryDifficulty, ...saved })
    writes.buildingTiers = BUILDING_IDS.map(id => ({
      id: `${playerId}_${id}`, player_id: playerId, building_id: id, tier: tiers[id]!,
    }))
  }
  return Object.keys(writes).length > 0 ? writes : null
}
