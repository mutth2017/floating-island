import type { BuildingLevel } from '../../engine/types'
import { C, type BuildingKit } from '../buildingKit'

/** Each model stands on its own plate. Level 2 is clearly bigger than level 1, level 3 is a landmark. */
export type Model = (k: BuildingKit, level: BuildingLevel) => void

export const FRUIT = [0xf2a02c, 0xd9432f, 0x7db83c, 0xf0c93a] as const
export const FLOWERS = [0xf48fb4, 0xfdf3d0, 0xf6c945] as const
export const RED_CLOTH = [0xdc4f3f, C.white] as const
export const BLUE_CLOTH = [0x3a94bd, C.white] as const
export const YELLOW_CLOTH = [0xf0a53a, C.white] as const
export const GREEN_CLOTH = [C.green, C.white] as const

/** Draws on both side walls of a body between x1 and x2. Inside `draw`, +z points out of the wall. */
export function onSides(k: BuildingKit, x1: number, x2: number, z: number, draw: () => void): void {
  k.at(x2, 0, z, Math.PI / 2, draw)
  k.at(x1, 0, z, -Math.PI / 2, draw)
}
