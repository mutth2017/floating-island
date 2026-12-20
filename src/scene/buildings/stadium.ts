import * as THREE from 'three'
import { C, type BuildingKit } from '../buildingKit'
import type { Model } from './shared'

const FLAGS = [0xf0b232, 0xd9432f, 0x3b7fd0, 0xf0b232, 0xd9432f] as const

/** Running track around a football field */
const field = (k: BuildingKit, w: number, d: number): void => {
  const TRACK = 0xcb6049
  k.pill(TRACK, w, d, 0.02, 0.01)
  for (let i = 1; i <= 3; i++) {
    k.pill(0xf3c9b4, w - i * 0.13, d - i * 0.13, 0.005, 0.024 + i * 0.008)
    k.pill(TRACK, w - i * 0.13 - 0.035, d - i * 0.13 - 0.035, 0.005, 0.028 + i * 0.008)
  }
  k.pill(0x6cb546, w - 0.58, d - 0.58, 0.01, 0.055)
  const top = 0.07
  for (let i = 0; i < 3; i++) k.patch(0x7fc855, (w - 1.2) / 6, d - 0.6, ((i - 1) * (w - 1.2)) / 3, top, 0)
  const ring = new THREE.RingGeometry(0.15, 0.185, 18)
  ring.rotateX(-Math.PI / 2)
  k.flat(k.plain(k.add(ring, C.white, 0, top + 0.008, 0)))
  k.patch(C.white, 0.035, d - 0.6, 0, top + 0.006, 0)
  for (const side of [-1, 1]) {
    for (const z of [-0.2, 0.2]) k.patch(C.white, 0.25, 0.035, side * (w / 2 - 0.52), top + 0.006, z)
    for (const z of [-0.14, 0.14]) k.plain(k.box(C.white, 0.035, 0.2, 0.035, side * (w / 2 - 0.4), top, z))
    k.plain(k.box(C.white, 0.035, 0.035, 0.315, side * (w / 2 - 0.4), top + 0.2, 0))
  }
}

export const stadium: Model = (k, level) => {
  k.ground('grass', [2.9, 3.2, 3.5][level - 1]!, [2.3, 2.9, 3.1][level - 1]!)
  if (level === 1) {
    field(k, 2.4, 1.5)
    k.tube(C.stone, 0.1, 0.12, 0.08, 0.95, 0, -0.95)
    k.flag(C.white, 0.95, 0.05, -0.95, 0.9)
    k.fence(-0.6, -1.02, 0.9)
    k.fence(-1.05, 1.02, 0.6)
    k.fence(1, 1.02, 0.6)
    return
  }
  if (level === 2) {
    k.at(0, 0, 0.45, 0, () => field(k, 2.5, 1.5))
    for (let row = 0; row < 4; row++) {
      k.box(row % 2 ? 0x54719b : 0x6685b0, 2.1, 0.2 * (row + 1), 0.22, -0.2, 0, -0.5 - row * 0.22)
      k.plain(k.box(0xd28c53, 0.5, 0.02, 0.2, -0.2, 0.2 * (row + 1), -0.5 - row * 0.22))
    }
    for (const x of [-1.31, 0.91]) k.box(C.stone, 0.12, 0.95, 1, x, 0, -0.85)
    k.box(C.stone, 2.34, 1.05, 0.12, -0.2, 0, -1.33)
    FLAGS.forEach((color, i) => k.flag(color, -1.2 + i * 0.5, 1.05, -1.33))
    // Score board
    for (const x of [1.12, 1.42]) k.box(0x4a4f57, 0.06, 0.9, 0.06, x, 0, -1)
    k.box(0x3b424c, 0.62, 0.42, 0.1, 1.27, 0.75, -1)
    k.light(k.box(0xf7b23c, 0.4, 0.08, 0.02, 1.27, 1, -0.94))
    k.light(k.box(0xf7b23c, 0.18, 0.08, 0.02, 1.27, 0.84, -0.94))
    k.cypress(-1.45, -0.4, 1.3)
    k.cypress(1.42, -0.2, 1.2)
    k.bush(-1.35, 1.2)
    k.bush(1.35, 1.2)
    return
  }
  // Arena: rows of seats inside, arches outside
  const sx = 1.5
  const sz = 1.27
  field(k, 2, 1.5)
  ;[0x4f83bd, 0xd98b50, 0xe8b06a, 0xd98b50].forEach((color, i) => {
    const r = 0.67 + i * 0.065
    const y = 0.16 + i * 0.16
    // Profiles run so that the visible side is the inside
    k.plain(k.lathe(color, [[r + 0.075, y], [r, y], [r, 0]], sx, sz, 32))
  })
  k.lathe(0xe6dccb, [[1.02, 0], [1.02, 0.82], [1.06, 0.84], [1.06, 0.95], [0.92, 0.95], [0.92, 0.6]], sx, sz, 32)
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2
    const gate = i === 0
    k.at(Math.sin(a) * sx * 1.02, 0, Math.cos(a) * sz * 1.02, Math.atan2(Math.sin(a) / sx, Math.cos(a) / sz), () => {
      const w = gate ? 0.46 : 0.24
      const h = gate ? 0.42 : 0.3
      for (const [color, grow, out] of [[0xf6efe3, 0.07, 0.01], [gate ? 0x5c3a26 : 0x8a6a52, 0, 0.03]] as const) {
        k.plain(k.box(color, w + grow, h, 0.06, 0, 0, out))
        const top = k.plain(k.tube(color, (w + grow) / 2, (w + grow) / 2, 0.06, 0, 0, out, 12))
        top.rotation.x = Math.PI / 2
        top.position.y = h
      }
    })
    if (i % 3 === 1) k.flag(FLAGS[i % 5]!, Math.sin(a) * sx * 0.99, 0.95, Math.cos(a) * sz * 0.99, 0.45)
  }
  for (const [x, z] of [[-1.58, -1.3], [1.58, -1.3], [-1.58, 1.3], [1.58, 1.3]] as const) {
    k.tube(0x59616b, 0.035, 0.07, 1.6, x, 0, z, 4)
    k.at(x, 1.55, z, -Math.sign(x) * 0.5, () => {
      k.box(0x3b424c, 0.46, 0.32, 0.09)
      for (const dx of [-0.13, 0, 0.13]) for (const y of [0.06, 0.18]) k.light(k.box(0xfff3c4, 0.09, 0.08, 0.02, dx, y, 0.05))
    })
  }
  k.cypress(-1.2, 1.38, 0.9)
  k.cypress(1.2, 1.38, 0.9)
}
