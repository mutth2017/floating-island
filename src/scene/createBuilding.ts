import type * as THREE from 'three'
import type { BuildingLevel } from '../engine/types'
import { bakeDetailed } from './bakeDetailed'
import { BuildingKit } from './buildingKit'
import { fund } from './buildings/fund'
import { garden } from './buildings/garden'
import { harbor } from './buildings/harbor'
import { library } from './buildings/library'
import { market } from './buildings/market'
import { pharmacy } from './buildings/pharmacy'
import type { Model } from './buildings/shared'
import { stadium } from './buildings/stadium'
import { village } from './buildings/village'

const MODELS: Record<string, Model> = { library, pharmacy, stadium, market, fund, harbor, garden, village }

export function createBuilding(buildingId: string, level: BuildingLevel): THREE.Mesh {
  const kit = new BuildingKit()
  MODELS[buildingId]?.(kit, level)
  return bakeDetailed(kit.group)
}
