import { C, type BuildingKit } from '../buildingKit'
import { onSides, type Model } from './shared'

const CREAM = 0xeadfca

export const fund: Model = (k, level) => {
  const size = [2.6, 2.8, 3.1][level - 1]!
  k.ground('stone', size, size - 0.2)
  ;[bank, office, tower][level - 1]!(k)
}

/** Level 1: small bank with columns */
const bank = (k: BuildingKit): void => {
  k.box(C.navy, 2, 0.2, 1.9, 0, 0, -0.1)
  k.box(CREAM, 1.9, 0.08, 1.8, 0, 0.2, -0.1)
  k.box(CREAM, 1.55, 0.95, 1.2, 0, 0.28, -0.3)
  for (const x of [-0.8, -0.35, 0.35, 0.8]) {
    k.tube(0xf7eedd, 0.085, 0.1, 0.85, x, 0.33, 0.62, 10)
    for (const y of [0.28, 1.16]) k.box(CREAM, 0.25, 0.07, 0.25, x, y, 0.62)
  }
  k.box(CREAM, 2, 0.14, 1.85, 0, 1.23, -0.1)
  // Metal roof with seams, its gable to the front
  k.at(0, 1.37, -0.1, Math.PI / 2, () => {
    k.gable(0xf3e8d4, 1.8, 0.5, 1.9)
    const run = 1.05
    const rise = 0.55
    for (const side of [0, Math.PI]) k.at(0, 0, 0, side, () => {
      const sloped = (color: number, w: number, h: number, x: number, y: number) => {
        const mesh = k.box(color, w, h, Math.hypot(run, rise))
        mesh.position.set(x, rise / 2 + y, run / 2)
        mesh.rotation.x = Math.atan2(rise, run)
        return mesh
      }
      sloped(C.navy, 1.95, 0.07, 0, 0.03)
      for (let i = 0; i < 6; i++) k.plain(sloped(0x4c68a4, 0.03, 0.09, -0.8 + i * 0.32, 0.035))
    })
  })
  k.coin(0.17, 0, 1.43, 0.86)
  k.at(0, 0.28, 0, 0, () => k.door(0, 0.3, 0.42, 0.6))
  for (const z of [-0.6, 0]) onSides(k, -0.775, 0.775, z, () => k.window(0, 0.55, 0, 0.26, 0.32, { arch: true, frame: CREAM }))
  for (let i = 0; i < 3; i++) k.box(C.stone, 0.75, 0.09 * (3 - i), 0.13, 0, 0, 0.92 + i * 0.12)
  k.pot(-1.1, 1, 1.1)
  k.pot(1.1, 1, 1.1)
}

/** Level 2: three floors and a clock */
const office = (k: BuildingKit): void => {
  const front = 0.55
  const blue = 0x3a5288
  k.walls(blue, 2, 2.25, 1.5, 0, 0, -0.2, CREAM)
  for (const y of [0.72, 1.45, 2.2]) k.box(CREAM, 2.1, y > 2 ? 0.16 : 0.08, 1.6, 0, y, -0.2)
  k.box(0xd8ccb8, 1.85, 0.03, 1.35, 0, 2.35, -0.2)
  k.box(0xbdb5a8, 0.4, 0.16, 0.3, 0.6, 2.36, -0.45)
  for (const x of [-0.98, 0.98]) for (const z of [-0.93, 0.53]) k.box(CREAM, 0.08, 2.2, 0.08, x, 0, z)
  for (const y of [0.2, 0.92, 1.66]) {
    for (const x of [-0.62, 0.62]) k.window(x, y, front, 0.24, 0.36, { frame: CREAM })
    for (const z of [-0.55, 0.15]) onSides(k, -1, 1, z, () => k.window(0, y, 0, 0.24, 0.36, { frame: CREAM }))
  }
  k.box(CREAM, 0.62, 2.45, 0.18, 0, 0, front)
  for (let i = 0; i < 4; i++) k.plain(k.box(i % 2 ? 0xb4e3f2 : C.glass, 0.42, 0.3, 0.04, 0, 0.95 + i * 0.33, front + 0.09))
  k.door(0, front + 0.09, 0.42, 0.55, 0x6fb7cf)
  k.box(CREAM, 0.8, 0.08, 0.45, 0, 0.7, front + 0.25)
  k.coin(0.18, 0, 0.78, front + 0.3)
  // Clock tower
  k.box(CREAM, 0.64, 0.65, 0.6, 0, 2.35, 0.3)
  k.hipRoof(blue, 0.8, 0.55, 0.76, 0, 0, 0, 3, 0.3)
  k.ball(C.gold, 0.06, 0, 3.52, 0.3, 1)
  for (const [color, r, depth] of [[C.gold, 0.22, 0.05], [C.white, 0.18, 0.07]] as const) {
    const face = k.plain(k.tube(color, r, r, depth, 0, 0, 0.6, 16))
    face.rotation.x = Math.PI / 2
    face.position.y = 2.7
  }
  k.plain(k.box(C.darkWood, 0.03, 0.13, 0.04, 0, 2.69, 0.63))
  k.plain(k.box(C.darkWood, 0.1, 0.03, 0.04, 0.04, 2.69, 0.63))
  for (const x of [-1.2, 1.2]) k.cypress(x, 0.95, 1.1, true)
  for (const x of [-0.65, 0.65]) k.bed(x, 0.85, 0.6, 0.26)
}

const glassBlock = (k: BuildingKit, w: number, h: number, d: number, x: number, z: number): void => {
  const BAR = 0x4f87a8
  const y = 0.87
  const rows = Math.round(h / 0.3)
  const cols = Math.round(w / 0.3)
  const deep = Math.round(d / 0.3)
  k.box(0x7fc3dc, w, h, d, x, y, z)
  for (let i = 0; i < rows; i++) {
    k.plain(k.box(BAR, w + 0.03, 0.03, d + 0.03, x, y + (i * h) / rows, z))
    // Some panes catch the sky
    for (let j = 0; j < cols; j++) if ((i * 3 + j * 5) % 7 < 2) {
      k.plain(k.box(0xc9f0f8, w / cols - 0.03, h / rows - 0.03, d + 0.015, x + ((j + 0.5) / cols - 0.5) * w, y + (i * h) / rows + 0.03, z))
    }
  }
  for (let j = 1; j < cols; j++) k.plain(k.box(BAR, 0.025, h, d + 0.03, x + (j / cols - 0.5) * w, y, z))
  for (let j = 1; j < deep; j++) k.plain(k.box(BAR, w + 0.03, h, 0.025, x, y, z + (j / deep - 0.5) * d))
  k.box(C.navy, w + 0.1, 0.1, d + 0.1, x, y + h, z)
  k.box(C.gold, w + 0.16, 0.07, d + 0.16, x, y + h + 0.1, z)
  k.plain(k.box(0x4a6196, w + 0.05, 0.02, d + 0.05, x, y + h + 0.16, z))
}

/** Level 3: glass tower that carries a giant coin */
const tower = (k: BuildingKit): void => {
  k.walls(C.navy, 2.35, 0.8, 1.75, 0, 0, -0.2)
  k.box(C.gold, 2.45, 0.07, 1.85, 0, 0.8, -0.2)
  k.plain(k.box(0x4a6196, 2.34, 0.03, 1.74, 0, 0.85, -0.2))
  for (const x of [-0.85, -0.45, 0.45, 0.85]) k.light(k.box(C.glow, 0.3, 0.46, 0.04, x, 0.2, 0.68))
  for (const z of [-0.75, -0.25, 0.25]) onSides(k, -1.175, 1.175, z, () => k.light(k.box(C.glow, 0.36, 0.46, 0.04, 0, 0.2, 0.01)))
  k.door(0, 0.68, 0.46, 0.56, C.glass)
  k.box(C.navy, 0.8, 0.08, 0.4, 0, 0.68, 0.85)
  glassBlock(k, 0.95, 1, 1.2, -0.65, -0.3)
  glassBlock(k, 0.95, 0.75, 1.2, 0.65, -0.3)
  glassBlock(k, 1.05, 1.75, 1.35, 0, -0.2)
  k.tube(C.gold, 0.2, 0.28, 0.1, 0, 2.78, -0.15, 12)
  k.coin(0.45, 0, 2.84, -0.15)
  for (const x of [-1.35, 1.35]) k.cypress(x, 0.95, 1.2, true)
  for (const x of [-0.65, 0.65]) k.bed(x, 1.05, 0.65, 0.26)
}
