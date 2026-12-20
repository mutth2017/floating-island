import type * as THREE from 'three'
import type { BuildingLevel } from '../engine/types'
import { bake } from './bake'
import { createLibrary } from './createLibrary'
import { Kit } from './kit'

const WHITE = 0xfdfbf5
const GLASS = 0x9fd5f5
const WOOD = 0xb07a45
const DARK_WOOD = 0x5c3317
const STONE = 0xb9b4aa
const GOLD = 0xf5bf2e
const WATER = 0x3f9fd8
const GREEN = 0x1fa35b

/** Each model fits a 3.6 x 3.2 plot. Level 2 adds to level 1; level 3 is a landmark. */
type Model = (k: Kit, level: BuildingLevel) => void

const cross = (k: Kit, size: number, x: number, y: number, z: number): void => {
  k.box(GREEN, size, size * 0.34, 0.16, x, y + size * 0.33, z)
  k.box(GREEN, size * 0.34, size, 0.16, x, y, z)
}

const pharmacy: Model = (k, level) => {
  const w = [2, 2.6, 2.6][level - 1]!
  k.box(WHITE, w, 1.4, 1.7)
  k.box(GREEN, w + 0.2, 0.2, 1.9, 0, 1.4)
  k.box(0x2f7d4f, 0.5, 0.85, 0.06, 0, 0, 0.87)
  for (const x of [-w / 3, w / 3]) k.box(GLASS, 0.5, 0.5, 0.06, x, 0.5, 0.87)
  if (level === 1) return cross(k, 0.8, 0, 1.6, 0.5)
  k.box(0x8fe0b0, w, 0.1, 0.6, 0, 1.12, 1.1)
  if (level === 2) {
    cross(k, 1.2, 0, 1.6, 0.4)
    k.tree(0x4f9a3a, 1.55, 0.9, 0.8)
    return
  }
  k.box(WHITE, 2.1, 1.2, 1.5, 0, 1.6)
  k.box(GREEN, 2.3, 0.2, 1.7, 0, 2.8)
  for (const x of [-0.7, 0.7]) k.box(GLASS, 0.45, 0.5, 0.06, x, 1.95, 0.77)
  cross(k, 1.3, 0, 3, 0.2)
  // A giant capsule beside the door
  k.tube(0xe5484d, 0.28, 0.28, 0.6, -1.6, 0.25, 0.95)
  k.ball(0xe5484d, 0.28, -1.6, 0, 0.95, 1)
  k.tube(WHITE, 0.28, 0.28, 0.55, -1.6, 0.85, 0.95)
  k.ball(WHITE, 0.28, -1.6, 1.12, 0.95, 1)
  k.tree(0x4f9a3a, 1.6, 0.9)
}

const stadium: Model = (k, level) => {
  const oval = (color: number, w: number, d: number, y: number) => {
    k.tube(color, 1, 1, 0.08, 0, y, 0, 24).scale.set(w, 1, d)
  }
  oval(0xd1553c, 1.75, 1.3, 0)
  oval(WHITE, 1.5, 1.07, 0.03)
  oval(0xd1553c, 1.44, 1.01, 0.05)
  oval(0x6cc04a, 1.18, 0.76, 0.08)
  k.box(WHITE, 0.05, 0.05, 1.3, 0, 0.14)
  if (level === 1) {
    k.tube(0x8a8f98, 0.04, 0.04, 1.1, -1.5, 0, -1)
    k.box(0xf97316, 0.6, 0.36, 0.05, -1.2, 0.75, -1)
    return
  }
  // Stand at the back
  const rows = level === 2 ? 2 : 3
  for (let i = 0; i < rows; i++) {
    k.box(i % 2 ? 0x3b82c4 : 0xf2b632, 2.9, 0.32 * (i + 1), 0.3, 0, 0, -1.4 - i * 0.28)
  }
  if (level === 2) {
    for (const x of [-1.6, 1.6]) {
      k.tube(0x8a8f98, 0.04, 0.04, 1.5, x, 0, -1.4)
      k.box(0xf97316, 0.5, 0.3, 0.05, x - 0.25, 1.15, -1.4)
    }
    return
  }
  k.box(WHITE, 3.2, 0.12, 1.3, 0, 1.75, -1.6)
  for (const x of [-1.5, 1.5]) k.box(0x8a8f98, 0.12, 1.75, 0.12, x, 0, -2)
  for (const x of [-1.75, 1.75]) {
    for (let i = 0; i < 2; i++) k.box(i ? 0x3b82c4 : 0xf2b632, 0.26, 0.28 * (i + 1), 1.7, x + Math.sign(x) * i * 0.24, 0, 0)
    k.tube(0x8a8f98, 0.05, 0.07, 2.6, x, 0, 1.15)
    k.box(0xfff1b0, 0.5, 0.32, 0.12, x, 2.5, 1.15)
  }
}

const stall = (k: Kit, color: number, x: number, z: number): void => {
  k.box(WOOD, 1.3, 0.55, 0.6, x, 0, z)
  for (const dx of [-0.6, 0.6]) k.box(DARK_WOOD, 0.07, 1.35, 0.07, x + dx, 0, z + 0.28)
  for (let i = 0; i < 5; i++) k.box(i % 2 ? WHITE : color, 0.29, 0.1, 1, x - 0.58 + i * 0.29, 1.35, z).rotation.x = 0.22
  ;[0xe5484d, 0xf2b632, 0x5aa83a].forEach((fruit, i) => k.ball(fruit, 0.15, x - 0.4 + i * 0.4, 0.52, z + 0.1))
}

const market: Model = (k, level) => {
  if (level === 1) {
    stall(k, 0xe5484d, 0, 0.2)
    k.box(WOOD, 0.5, 0.4, 0.5, 1.15, 0, 0.5)
    k.ball(0xf2b632, 0.2, 1.15, 0.3, 0.5)
    return
  }
  if (level === 2) {
    stall(k, 0xe5484d, -0.85, 0.5)
    stall(k, 0x2f86c9, 0.85, 0.5)
    stall(k, 0xf2a032, 0, -0.95)
    return
  }
  // Market hall
  k.box(0xf7dfb5, 3, 1.7, 1.5, 0, 0, -0.75)
  k.box(0x8c3b2a, 0.9, 1.1, 0.06, 0, 0, 0.02)
  k.gable(0xe5484d, 3.4, 1, 2, 0, 1.7, -0.75)
  k.gable(WHITE, 0.5, 1.04, 2.04, -0.85, 1.7, -0.75)
  k.gable(WHITE, 0.5, 1.04, 2.04, 0.85, 1.7, -0.75)
  k.box(GOLD, 1.3, 0.35, 0.1, 0, 1.25, 0.05)
  stall(k, 0x2f86c9, -1.05, 1)
  stall(k, 0xf2a032, 1.05, 1)
}

const coin = (k: Kit, r: number, x: number, y: number, z: number): void => {
  k.tube(GOLD, r, r, 0.14, x, y + r - 0.07, z, 14).rotation.x = Math.PI / 2
  k.tube(0xffdf7a, r * 0.65, r * 0.65, 0.18, x, y + r - 0.09, z, 14).rotation.x = Math.PI / 2
}

const fund: Model = (k, level) => {
  const NAVY = 0x35517d
  k.box(STONE, 2.6, 0.2, 2.1)
  if (level < 3) {
    const h = level === 1 ? 1.1 : 1.3
    if (level === 2) k.box(0x5f7fae, 2, 2.6, 1.3, 0, 0.2, -0.2)
    k.box(0xe9edf3, 2.2, h, 1.5, 0, 0.2)
    for (const x of [-0.9, -0.35, 0.35, 0.9]) k.tube(WHITE, 0.1, 0.12, h, x, 0.2, 0.9)
    k.gable(NAVY, 2.5, 0.01, 2, 0, h + 0.2)
    k.pyramid(NAVY, 2.6, level === 1 ? 0.8 : 0.5, 2.1, 0, h + 0.2, 0.02)
    k.box(NAVY, 0.45, 0.8, 0.06, 0, 0.2, 0.78)
    if (level === 1) return coin(k, 0.3, 0, 1.55, 0.95)
    for (const x of [-0.6, 0, 0.6]) k.box(GLASS, 0.36, 0.5, 0.06, x, 2.05, 0.46)
    k.box(NAVY, 2.2, 0.16, 1.5, 0, 2.8, -0.2)
    return coin(k, 0.42, 0, 2.9, 0.1)
  }
  // Glass tower with a growing bar chart beside it
  k.box(0xe9edf3, 2.4, 0.9, 1.8, 0, 0.2)
  k.box(0x5f8fcf, 1.5, 3, 1.3, -0.35, 1.1)
  for (let i = 0; i < 4; i++) k.box(0xcfe8fb, 1.56, 0.14, 1.36, -0.35, 1.5 + i * 0.7)
  k.box(NAVY, 1.7, 0.18, 1.5, -0.35, 4.1)
  coin(k, 0.5, -0.35, 4.28, 0)
  k.box(NAVY, 0.5, 0.75, 0.06, 0, 0.2, 0.92)
  ;[0.5, 0.95, 1.5].forEach((h, i) => k.box(0x34b36a, 0.24, h, 0.4, 0.62 + i * 0.28, 1.1, 0.4))
}

const sailBoat = (k: Kit, hull: number, size: number, x: number, z: number): void => {
  k.box(hull, 1.2 * size, 0.3 * size, 0.5 * size, x, 0.08, z)
  k.cone(hull, 0.35 * size, 0.5 * size, x + 0.8 * size, 0.0, z, 4).rotation.z = -Math.PI / 2
  k.tube(DARK_WOOD, 0.04, 0.05, 1.6 * size, x, 0.3 * size, z)
  const sail = k.cone(WHITE, 0.62 * size, 1.2 * size, x + 0.06, 0.6 * size, z, 3)
  sail.scale.z = 0.12
}

const harbor: Model = (k, level) => {
  k.box(0xe9d39b, 3.5, 0.06, 3.1)
  k.box(WATER, 3.2, 0.06, level === 1 ? 1.9 : 2, 0, 0.04, 0.45)
  const pier = level === 1 ? 1.4 : 1.8
  k.box(WOOD, 0.6, 0.1, pier, -0.9, 0.28, 0.35)
  for (const dz of [-pier / 2 + 0.15, pier / 2 - 0.15]) {
    for (const x of [-1.15, -0.65]) k.tube(DARK_WOOD, 0.06, 0.06, 0.45, x, 0, 0.35 + dz, 6)
  }
  if (level === 1) {
    // Rowing boat
    k.box(0xd94f3d, 1, 0.26, 0.5, 0.55, 0.08, 0.6)
    k.box(0xf7dfb5, 0.8, 0.06, 0.34, 0.55, 0.32, 0.6)
    k.tube(WOOD, 0.03, 0.03, 1.1, 0.55, 0.1, 0.6).rotation.x = 1.2
    return
  }
  sailBoat(k, 0xd94f3d, level === 2 ? 1 : 1.15, 0.6, 0.6)
  k.box(0xe9edf3, 1.3, 0.8, 0.8, -0.5, 0.06, -1.1)
  k.gable(0x2f6f9f, 1.5, 0.5, 1, -0.5, 0.86, -1.1)
  k.box(0x2f6f9f, 0.4, 0.55, 0.06, -0.5, 0.06, -0.68)
  if (level === 2) return
  // Lighthouse
  for (let i = 0; i < 4; i++) k.tube(i % 2 ? WHITE : 0xd94f3d, 0.36 - i * 0.04, 0.4 - i * 0.04, 0.62, 1.2, 0.06 + i * 0.62, -1.05)
  k.tube(0xffe08a, 0.22, 0.22, 0.34, 1.2, 2.54, -1.05)
  k.cone(0xd94f3d, 0.36, 0.4, 1.2, 2.88, -1.05)
  for (const [x, c] of [[-1.45, 0xf2a032], [-1.45, 0x3b82c4]] as const) k.box(c, 0.45, 0.35, 0.45, x, c === 0xf2a032 ? 0.06 : 0.41, -1.05)
}

const garden: Model = (k, level) => {
  const PINK = 0xf7a8c4
  k.box(0x84c453, 3.2, 0.08, 2.7)
  const bed = (x: number, z: number) => {
    k.box(0x7a5230, 0.9, 0.16, 0.5, x, 0.06, z)
    ;[0xf472b6, 0xfacc15, 0xffffff, 0xa78bfa].forEach((c, i) => k.ball(c, 0.13, x - 0.33 + i * 0.22, 0.18, z + (i % 2 ? 0.1 : -0.1)))
  }
  bed(-0.9, 0.85)
  bed(0.9, 0.85)
  k.tree(0x4f9a3a, -0.9, -0.6, level === 1 ? 1.2 : 1.4)
  if (level === 1) return k.tree(PINK, 0.9, -0.5)
  k.tree(PINK, 1.15, -0.8, 1.5)
  // Pond and stepping stones
  k.tube(STONE, 0.62, 0.62, 0.12, 0, 0.04, 0.2, 12)
  k.tube(WATER, 0.5, 0.5, 0.14, 0, 0.05, 0.2, 12)
  if (level === 2) return k.tree(0x5aa83a, 0, -0.95, 1.1)
  // Pavilion
  k.tube(0xf0e2c8, 0.95, 1, 0.2, 0, 0.06, -0.75, 6)
  for (let i = 0; i < 6; i++) k.tube(0xc2452d, 0.06, 0.06, 1.1, Math.sin(i * Math.PI / 3) * 0.75, 0.26, -0.75 + Math.cos(i * Math.PI / 3) * 0.75, 6)
  k.cone(0x2f8f83, 1.3, 0.65, 0, 1.36, -0.75, 6)
  k.cone(0x2f8f83, 0.75, 0.6, 0, 1.85, -0.75, 6)
  k.ball(GOLD, 0.14, 0, 2.4, -0.75)
  k.tree(PINK, -1.35, 0.1, 1)
  k.tree(PINK, 1.35, 0.15, 0.9)
}

const village: Model = (k, level) => {
  const cottage = (roof: number, wall: number, x: number, z: number, s = 1) => {
    k.box(wall, 1.2 * s, 0.8 * s, 1 * s, x, 0, z)
    k.gable(roof, 1.4 * s, 0.65 * s, 1.3 * s, x, 0.8 * s, z)
    k.box(DARK_WOOD, 0.28 * s, 0.5 * s, 0.06, x - 0.2 * s, 0, z + 0.52 * s)
    k.box(GLASS, 0.28 * s, 0.26 * s, 0.06, x + 0.3 * s, 0.32 * s, z + 0.52 * s)
    k.box(0x9a5a40, 0.18 * s, 0.5 * s, 0.18 * s, x + 0.35 * s, 1.1 * s, z - 0.15 * s)
  }
  const fence = (from: number, to: number, z: number) => {
    for (let x = from; x <= to + 0.01; x += 0.3) k.box(WHITE, 0.08, 0.36, 0.06, x, 0, z)
    k.box(WHITE, to - from, 0.07, 0.05, (from + to) / 2, 0.18, z)
  }
  if (level === 1) {
    cottage(0xe0792f, 0xfbe7c6, 0, -0.1, 1.25)
    fence(-1.3, -0.7, 1)
    return fence(0.4, 1.3, 1)
  }
  cottage(0xe0792f, 0xfbe7c6, -0.95, 0.35, 1.1)
  cottage(0x3f8f8a, 0xfdf3df, 0.95, 0.35, 1.1)
  fence(-1.5, 1.5, 1.4)
  if (level === 2) return k.tree(0x4f9a3a, 0, -0.9, 1.3)
  cottage(0xb5475f, 0xfbe7c6, -0.85, -1.05, 1)
  // Windmill
  k.tube(0xf7efe0, 0.36, 0.55, 2, 0.85, 0, -1.05)
  k.cone(0xb5475f, 0.5, 0.5, 0.85, 2, -1.05)
  for (let i = 0; i < 4; i++) {
    const blade = k.box(0x8a5a33, 0.16, 1.1, 0.05, 0.85, 1.95, -0.5)
    blade.geometry.translate(0, 0.55, 0)
    blade.position.y = 1.95
    blade.rotation.z = Math.PI / 4 + (i * Math.PI) / 2
  }
}

const MODELS: Record<string, Model> = { pharmacy, stadium, market, fund, harbor, garden, village }

export function createBuilding(buildingId: string, level: BuildingLevel): THREE.Mesh {
  if (buildingId === 'library') return bake(createLibrary(level))
  const kit = new Kit()
  MODELS[buildingId]?.(kit, level)
  return bake(kit.group)
}
