import * as THREE from 'three'
import { C, shade, type BuildingKit } from '../buildingKit'
import { FLOWERS, type Model } from './shared'

const lantern = (k: BuildingKit, x: number, z: number): void => {
  k.tube(C.stone, 0.07, 0.1, 0.26, x, 0, z, 6)
  k.box(C.stone, 0.2, 0.05, 0.2, x, 0.26, z)
  k.light(k.box(C.glow, 0.13, 0.12, 0.13, x, 0.31, z))
  k.pyramid(0x9b9792, 0.32, 0.15, 0.32, x, 0.43, z)
}

/** Pond with stones along its edge and two fish */
const pond = (k: BuildingKit, x: number, z: number, rx: number, rz: number): void => {
  k.disc(0x8a8580, rx + 0.07, rz + 0.07, x, 0.014, z)
  k.disc(0x2f93c4, rx, rz, x, 0.022, z)
  k.disc(0x57b8e0, rx * 0.8, rz * 0.75, x, 0.03, z)
  const n = Math.round((rx + rz) * 11)
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    k.rock(x + Math.cos(a) * (rx + 0.05), z + Math.sin(a) * (rz + 0.05), 0.5 + ((i * 7) % 5) * 0.09)
  }
  for (const [dx, dz, turn] of [[-0.35, 0.16, 0.5], [0.42, -0.2, -0.6]] as const) k.at(x + dx * rx, 0.035, z + dz * rz, turn, () => {
    k.disc(0xf0692e, 0.12, 0.05, 0, 0.004, 0)
    k.disc(C.white, 0.045, 0.035, 0.02, 0.008, 0)
    k.disc(0xf0692e, 0.04, 0.065, -0.13, 0.004, 0)
  })
}

const bridge = (k: BuildingKit, x: number, z: number, length: number, turn: number): void => k.at(x, 0, z, turn, () => {
  const n = 9
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n - 0.5
    const y = 0.06 + Math.cos(t * Math.PI) * 0.2
    const tilt = Math.sin(t * Math.PI) * -0.6
    k.box(shade(C.plank, 0.9 + (i % 3) * 0.08), length / n + 0.01, 0.06, 0.42, t * length, y, 0).rotation.z = tilt
    for (const side of [-0.22, 0.22]) {
      if (i % 2 === 0) k.plain(k.box(C.darkWood, 0.045, 0.22, 0.045, t * length, y, side))
      k.plain(k.box(C.darkWood, length / n + 0.03, 0.05, 0.05, t * length, y + 0.2, side)).rotation.z = tilt
    }
  }
})

/** Open wooden house with a swept slate roof */
const pavilion = (k: BuildingKit, z: number): void => k.at(0, 0, z, 0, () => {
  const POST = 0x93522a
  const SLATE = 0x5b6784
  k.box(C.stone, 1.5, 0.16, 1.3)
  k.box(C.plank, 1.36, 0.08, 1.16, 0, 0.16)
  k.box(C.stone, 0.45, 0.1, 0.25, 0, 0, 0.75)
  for (const x of [-0.58, 0.58]) {
    for (const dz of [-0.48, 0.48]) k.tube(POST, 0.06, 0.06, 1, x, 0.24, dz, 8)
    for (const y of [0.34, 0.48]) {
      k.plain(k.box(POST, 0.05, 0.05, 0.96, x, y, 0))
      k.plain(k.box(POST, 0.3, 0.05, 0.05, x * 0.7, y, 0.48))
    }
  }
  for (const y of [0.34, 0.48]) k.plain(k.box(POST, 1.1, 0.05, 0.05, 0, y, -0.48))
  k.box(POST, 1.3, 0.1, 1.1, 0, 1.2)
  const steps = [[1.08, 0], [0.82, 0.14], [0.56, 0.34], [0.3, 0.62], [0.08, 0.92]] as const
  for (let i = 0; i < steps.length - 1; i++) {
    const [a, y0] = steps[i]!
    const [b, y1] = steps[i + 1]!
    k.frustum(i % 2 ? shade(SLATE, 0.88) : SLATE, a * 1.75, y1 - y0, a * 1.55, b * 1.75, b * 1.55, 0, 1.3 + y0)
  }
  // Corners that turn up
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.at(sx * 0.9, 1.3, sz * 0.8, Math.atan2(sx, sz), () => {
    k.box(shade(SLATE, 0.75), 0.09, 0.08, 0.2).rotation.x = -0.4
  })
  k.ball(C.gold, 0.1, 0, 2.18, 0, 1)
  k.cone(C.gold, 0.05, 0.16, 0, 2.34, 0, 8)
})

export const garden: Model = (k, level) => {
  const size = [2.6, 3.1, 3.4][level - 1]!
  k.ground('grass', size, size - 0.2)
  const stones = (places: readonly (readonly [number, number])[]) => places.forEach(([x, z], i) => k.disc(i % 2 ? 0xc4c0b8 : 0xb3afa7, 0.15, 0.1, x, 0.02, z))
  if (level === 1) {
    k.blossom(0, -0.75, 1.3)
    for (const x of [-0.6, 0.55]) k.bush(x, -0.8, 1.2)
    stones([[0, 1.05], [0.12, 0.8], [-0.08, 0.58], [0.1, 0.36], [-0.2, 0.18], [0.35, 0.2], [0.6, 0.02], [-0.5, 0.05]])
    for (const x of [-0.78, 0.78]) k.bed(x, 0.62, 0.8, 0.7, FLOWERS, C.stone)
    k.box(C.stone, 0.4, 0.14, 0.16, -0.95, 0, -0.35)
    for (let i = 0; i < 5; i++) k.plain(k.ball(FLOWERS[i % 3]!, 0.07, -0.25 + i * 0.12, 0, -0.2))
    return
  }
  if (level === 2) {
    // Raked sand
    k.patch(0xefdcb4, 2.5, 0.85, 0.05, 0.006, 0.95)
    for (const [r, x] of [[0.36, 0.6], [0.24, 0.6], [0.12, 0.6], [0.28, -0.7], [0.16, -0.7]] as const) {
      const ring = new THREE.RingGeometry(r - 0.03, r, 22)
      ring.rotateX(-Math.PI / 2)
      k.flat(k.plain(k.add(ring, 0xcfb683, x, 0.014, 0.97)))
    }
    pond(k, -0.66, -0.05, 0.5, 0.36)
    pond(k, 0.66, 0.1, 0.5, 0.34)
    bridge(k, 0, 0, 0.8, -0.15)
    k.blossom(-0.1, -1, 1.35)
    k.blossom(-1.15, -0.8, 1.05)
    k.blossom(1.15, -0.65, 1.1)
    for (const [x, z] of [[0.5, -1.05], [-0.62, -1.1], [1.35, 0.5], [-1.35, 0.5]] as const) k.bush(x, z, 1.1)
    lantern(k, 0.62, -0.62)
    stones([[-0.05, 1.25], [0.05, 1], [-0.1, 0.75], [0.05, 0.52]])
    return
  }
  pond(k, -0.6, 0.75, 0.72, 0.4)
  pond(k, 0.85, 0.5, 0.42, 0.34)
  bridge(k, 0.28, 0.6, 0.8, -0.3)
  pavilion(k, -0.6)
  k.blossom(-1.25, -0.45, 1.15)
  k.blossom(1.25, -0.6, 1.1)
  k.blossom(-1.1, -1.25, 0.85)
  k.blossom(1.1, -1.3, 0.8)
  lantern(k, 1.45, 0.2)
  lantern(k, 0.25, 1.35)
  for (const [x, z] of [[-1.5, 0.15], [-0.6, -1.42], [0.6, -1.42], [1.25, 1.25]] as const) k.bush(x, z, 1.1)
  k.rock(-1.45, 1.2, 1.5)
  k.rock(-1.2, 1.35, 1.1)
  stones([[0.65, 1.4], [0.55, 1.15], [0, 0.22]])
}
