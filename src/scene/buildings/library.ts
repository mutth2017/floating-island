import type * as THREE from 'three'
import { C } from '../buildingKit'
import { FLOWERS, onSides, type Model } from './shared'

export const library: Model = (k, level) => {
  const roof = C.terracotta
  if (level === 1) {
    k.ground('grass', 2.9, 2.6)
    k.patch(C.sand, 0.5, 0.75, 0, 0.005, 0.92)
    k.walls(C.cream, 1.9, 0.95, 1.4, 0, 0, -0.15)
    for (const x of [-0.95, 0.95]) for (const z of [-0.85, 0.55]) k.box(C.wood, 0.12, 0.95, 0.12, x, 0, z)
    k.roof(roof, C.cream, 1.9, 0.75, 1.4, 0, 0.95, -0.15)
    k.door(0, 0.55, 0.4, 0.55, C.darkWood, true)
    for (const x of [-0.6, 0.6]) k.window(x, 0.34, 0.55, 0.3, 0.28, { arch: true, flowers: true })
    onSides(k, -0.95, 0.95, -0.15, () => k.window(0, 0.34, 0, 0.36, 0.34))
    k.dormer(roof, C.cream, 0, 1.2, 0.35)
    k.chimney(0.6, 1.2, -0.45)
    k.bush(-1.2, 0.75)
    k.bush(1.2, 0.7, 0.9)
    k.cypress(1.25, -0.7, 1.1)
    return
  }
  const big = level === 3
  const w = big ? 2.7 : 2.4
  const d = big ? 1.75 : 1.6
  const front = d / 2 - 0.15
  k.ground('grass', big ? 3.9 : 3.3, big ? 3.2 : 2.9)
  k.patch(C.sand, 0.7, 0.8, 0, 0.005, front + 0.55)
  k.walls(C.cream, w, 1.5, d, 0, 0, -0.15)
  for (const x of [-w / 2, w / 2]) for (const z of [-d / 2 - 0.15, front]) k.box(C.wood, 0.15, 1.5, 0.15, x, 0, z)
  k.box(C.wood, w + 0.16, 0.1, d + 0.16, 0, 1.45, -0.15)
  k.box(C.wood, w + 0.06, 0.07, d + 0.06, 0, 0.78, -0.15)
  for (const x of [-0.85, 0.85]) {
    k.window(x, 0.2, front, 0.4, 0.32, { arch: true })
    k.window(x, 0.95, front, 0.32, 0.26, { arch: true })
  }
  for (const z of [-0.6, 0.15]) onSides(k, -w / 2, w / 2, z, () => {
    k.window(0, 0.22, 0, 0.34, 0.3, { arch: true })
    k.window(0, 0.95, 0, 0.3, 0.26, { arch: true })
  })
  // Mansard roof with dormers
  const rise = big ? 0.85 : 0.65
  k.hipRoof(roof, w + 0.3, rise, d + 0.3, w - 0.5, d - 0.7, 0, 1.55, -0.15)
  k.box(C.wood, w - 0.4, 0.1, d - 0.6, 0, 1.55 + rise, -0.15)
  k.box(C.plank, w - 0.52, 0.04, d - 0.72, 0, 1.65 + rise, -0.15)
  for (const x of big ? [-0.85, 0, 0.85] : [-0.7, 0.7]) k.dormer(roof, C.cream, x, 1.62, front + 0.02, big ? 1 : 0.9)
  // Porch, with a reading balcony on top at level 2
  for (const x of [-0.42, 0.42]) k.box(C.darkWood, 0.1, 0.85, 0.1, x, 0, front + 0.42)
  if (big) k.roof(roof, C.wood, 0.95, 0.35, 0.55, 0, 0.85, front + 0.26, 'z', 0.08)
  else {
    k.box(C.plank, 1.1, 0.08, 0.62, 0, 0.85, front + 0.28)
    for (let i = 0; i < 6; i++) k.plain(k.box(C.darkWood, 0.04, 0.22, 0.04, -0.5 + i * 0.2, 0.93, front + 0.56))
    k.box(C.wood, 1.12, 0.05, 0.06, 0, 1.13, front + 0.56)
    k.window(0, 0.95, front, 0.34, 0.34, { arch: true })
  }
  k.door(0, front, 0.46, 0.5, C.darkWood, true)
  k.box(C.stone, 1.05, 0.08, 0.6, 0, 0, front + 0.28)
  for (const x of [-1, 1]) k.bed(x, front + 0.28, 0.85, 0.32, FLOWERS)
  for (const x of big ? [-1.72] : [-1.45, 1.45]) k.cypress(x, 0.1, 1.5)
  k.bush(big ? 1.65 : 1.4, 0.85, 1.1)
  if (!big) return

  // Round tower
  const tx = w / 2 + 0.05
  k.tube(C.cream, 0.42, 0.45, 2.5, tx, 0, -0.85, 14)
  k.tube(C.wood, 0.49, 0.49, 0.1, tx, 2.45, -0.85, 14)
  k.roundRoof(roof, 0.56, 0.85, tx, 2.55, -0.85)
  k.ball(C.gold, 0.08, tx, 3.36, -0.85, 1)
  k.at(tx, 0, -0.85, 0.3, () => k.window(0, 1.8, 0.4, 0.22, 0.28, { arch: true }))

  // Giant open book, leaning back on the roof
  k.at(-0.15, 1.7 + rise, -0.35, 0, () => {
    for (const side of [-1, 1]) k.at(0, 0, 0, 0, () => {
      const page = (mesh: THREE.Mesh) => {
        // Hinge at the spine, then tip the whole book towards the viewer
        mesh.geometry.translate(side * 0.5, 0, 0)
        mesh.rotation.set(0.7, 0, side * 0.22)
        return mesh
      }
      const y = 0.32
      page(k.box(0xa8352c, 1, 0.07, 0.86)).position.set(0, y, 0)
      const paper = page(k.box(0xfff6dc, 0.9, 0.1, 0.76))
      paper.position.set(0, y + 0.06, 0.05)
      for (let line = 0; line < 4; line++) {
        const ink = k.plain(page(k.box(0xc3a57c, 0.58, 0.012, 0.045)))
        ink.geometry.translate(0, 0.056, -0.24 + line * 0.15)
        ink.position.copy(paper.position)
      }
    })
    k.box(C.darkWood, 0.5, 0.2, 0.3, 0, 0, 0)
  })
}
