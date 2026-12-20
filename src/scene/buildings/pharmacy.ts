import * as THREE from 'three'
import { C, shade, type BuildingKit } from '../buildingKit'
import { FLOWERS, GREEN_CLOTH, onSides, type Model } from './shared'

const cross = (k: BuildingKit, size: number, x: number, y: number, z: number): void => {
  const dark = 0x2fae5a
  const bright = 0x6fdb8c
  k.box(dark, size, size * 0.36, 0.1, x, y + size * 0.32, z)
  k.box(dark, size * 0.36, size, 0.1, x, y, z)
  k.plain(k.box(bright, size * 0.8, size * 0.16, 0.12, x, y + size * 0.42, z))
  k.plain(k.box(bright, size * 0.16, size * 0.8, 0.12, x, y + size * 0.1, z))
}

export const pharmacy: Model = (k, level) => {
  const size = [2.6, 3, 3.3][level - 1]!
  k.ground('stone', size, size - 0.2)
  const w = level === 1 ? 1.5 : 1.7
  const d = level === 1 ? 1.5 : 1.75
  const x = level === 3 ? -0.55 : level === 2 ? -0.2 : 0
  const z = level === 1 ? -0.2 : -0.3
  const front = z + d / 2
  const h = level === 1 ? 0.95 : 1.05
  k.walls(C.white, w, h, d, x, 0, z)
  k.roof(C.green, C.white, w, level === 1 ? 0.85 : 1, d, x, h, z, 'z')
  cross(k, 0.42, x, h + 0.14, front + 0.04)
  k.door(x - 0.25, front, 0.36, 0.6, level === 3 ? C.green : C.darkWood)
  if (level === 1) k.awning([C.green, shade(C.green, 1.25)], 0.65, 0.35, x - 0.25, 0.92, front)
  if (level === 2) k.awning(GREEN_CLOTH, w + 0.05, 0.45, x, 1.1, front)
  if (level === 3) {
    for (const dx of [-0.32, 0.32]) k.tube(C.cream, 0.05, 0.06, 0.72, x - 0.25 + dx, 0, front + 0.36)
    k.roof(C.green, C.white, 0.74, 0.28, 0.42, x - 0.25, 0.72, front + 0.2, 'z', 0.08)
  }
  k.window(x + 0.42, 0.36, front, 0.28, 0.3, { flowers: level < 3, arch: level === 3 })
  for (const dz of [-0.4, 0.35]) onSides(k, x - w / 2, x + w / 2, z + dz, () => k.window(0, 0.38, 0, 0.34, 0.34, { flowers: true }))
  k.pot(x - w / 2 - 0.2, front + 0.2, 1.3)
  k.pot(x + w / 2 + 0.05, front + 0.25, 1.1, 0xf48fb4)
  if (level === 1) {
    k.box(C.wood, 0.2, 0.06, 0.6, 1.05, 0.17, 0)
    for (const dz of [-0.2, 0.2]) k.box(C.darkWood, 0.16, 0.17, 0.06, 1.05, 0, dz)
    return
  }
  k.chimney(x - 0.5, h + 0.35, z - 0.5, 0.65)
  k.pot(x - w / 2 - 0.25, front - 0.35, 1.1)
  if (level === 2) {
    k.at(x + w / 2 - 0.12, 0, z + 0.1, Math.PI / 2, () => k.dormer(C.green, C.white, 0, h + 0.15, 0))
    k.bed(1.1, 0.75, 0.6, 0.5)
    k.bed(1.1, 0.1, 0.6, 0.5)
    k.bed(1.1, -0.55, 0.6, 0.5, FLOWERS)
    return
  }
  greenhouse(k, 0.98)
  k.bed(1, 1.05, 0.85, 0.4)
  // Giant capsule standing in a pot on the roof
  const cx = x + 0.4
  k.box(C.white, 0.6, 0.75, 0.6, cx, h + 0.25, z + 0.05)
  k.box(C.stone, 0.68, 0.08, 0.68, cx, h + 1, z + 0.05)
  cross(k, 0.3, cx, h + 0.6, z + 0.38)
  for (const [color, up] of [[0x35a866, false], [0xfffdf6, true]] as const) {
    const geometry = new THREE.CapsuleGeometry(0.26, 0.5, 5, 14)
    const p = geometry.getAttribute('position')
    for (let i = 0; i < p.count; i++) if (p.getY(i) > 0 !== up) p.setY(i, 0)
    k.add(geometry, color, cx + 0.08, h + 1.56, z + 0.05).rotation.z = -0.5
  }
  k.cypress(-1.48, -0.6, 1.5)
}

const greenhouse = (k: BuildingKit, x: number): void => {
  const BAR = 0x2f7f64
  const r = 0.55
  const wall = 0.42
  const z = -0.18
  for (let i = 0; i < 4; i++) {
    const half = new THREE.Shape()
    half.absarc(0, 0, r, 0, Math.PI, false)
    const glass = new THREE.ExtrudeGeometry(half, { depth: 0.36, bevelEnabled: false, curveSegments: 10 })
    k.plain(k.add(glass, i % 2 ? 0xb5eadd : 0x9bdacd, x, wall, -0.9 + i * 0.36))
  }
  k.box(0x9bdacd, r * 2, wall, 1.44, x, 0, z)
  k.box(C.stone, r * 2 + 0.08, 0.1, 1.52, x, 0, z)
  for (let i = 0; i <= 4; i++) {
    const bow = new THREE.TorusGeometry(r + 0.01, 0.025, 4, 14, Math.PI)
    k.flat(k.plain(k.add(bow, BAR, x, wall, -0.9 + i * 0.36)))
    for (const dx of [-r, r]) k.plain(k.box(BAR, 0.05, wall, 0.05, x + dx, 0, -0.9 + i * 0.36))
  }
  for (let i = 0; i <= 4; i++) {
    const a = (i / 4) * Math.PI
    k.plain(k.box(BAR, 0.045, 0.045, 1.44, x + Math.cos(a) * r, wall - 0.02 + Math.sin(a) * r, z))
  }
  k.plain(k.box(BAR, 0.4, 0.62, 0.04, x, 0, 0.56))
  k.plain(k.box(0xd2f3ea, 0.3, 0.52, 0.05, x, 0.04, 0.57))
}
