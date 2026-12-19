import type { BuildingLevel } from '../engine/types'

export interface BuildingDef {
  id: string
  name: string
  area: string
  maxLevel: BuildingLevel
  player_id: string
}

export const BUILDINGS: BuildingDef[] = [
  {
    id: 'library',
    name: 'ห้องสมุด',
    area: 'library',
    maxLevel: 3,
    player_id: 'mut',
  },
]
