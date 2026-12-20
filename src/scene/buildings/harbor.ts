import * as THREE from 'three'
import { C, shade, type BuildingKit } from '../buildingKit'
import type { Model } from './shared'

const DECK = 0.31
const CANVAS = 0xfff3da

/** Wooden deck; the planks lie across `along` */
const planks = (k: BuildingKit, w: number, d: number, x: number, z: number, along: 'x' | 'z'): void => {
  k.box(C.darkWood, w - 0.04, 0.05, d - 0.04, x, DECK - 0.09, z)
  const n = Math.round((along === 'x' ? w : d) / 0.17)
  for (let i = 0; i < n; i++) {
    const at = (i + 0.5) / n - 0.5
    const color = shade(C.plank, 0.88 + ((i * 37) % 10) / 40)
    if (along === 'x') k.plain(k.box(color, w / n - 0.015, 0.05, d, x + at * w, DECK - 0.05, z))
    else k.plain(k.box(color, w, 0.05, d / n - 0.015, x, DECK - 0.05, z + at * d))
  }
}

const posts = (k: BuildingKit, places: readonly (readonly [number, number])[]): void => {
  for (const [x, z] of places) {
    k.tube(C.darkWood, 0.07, 0.07, 0.52, x, -0.02, z, 8)
    k.plain(k.tube(C.plank, 0.072, 0.072, 0.03, x, 0.49, z, 8))
    const foam = new THREE.RingGeometry(0.08, 0.12, 10)
    foam.rotateX(-Math.PI / 2)
    k.flat(k.plain(k.add(foam, 0xc9ecf7, x, 0.006, z)))
  }
}

/** Triangle of cloth that can be seen from both sides */
const cloth = (k: BuildingKit, color: number, a: number[], b: number[], c: number[]): void => {
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...b], 3))
  geometry.computeVertexNormals()
  k.plain(k.add(geometry, color, 0, 0, 0))
}

/** Square sail, blown towards the bow */
const squareSail = (k: BuildingKit, w: number, h: number, x: number, y: number): void => {
  const geometry = new THREE.BoxGeometry(0.03, h, w, 1, 3, 4)
  const p = geometry.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    const v = p.getY(i) / h
    p.setX(i, p.getX(i) + 0.14 * (1 - 4 * v * v))
    p.setZ(i, p.getZ(i) * (1 - v * 0.2))
  }
  geometry.computeVertexNormals()
  k.add(geometry, CANVAS, x, y + h / 2, 0)
}

const shed = (k: BuildingKit, x: number, z: number): void => k.at(x, DECK, z, 0, () => {
  k.walls(C.cream, 0.95, 0.62, 0.75, 0, 0, 0, C.wood)
  k.roof(0xa5683a, C.cream, 0.95, 0.42, 0.75, 0, 0.62, 0, 'x', 0.12)
  k.door(0.18, 0.375, 0.26, 0.42, C.darkWood)
  k.window(-0.22, 0.2, 0.375, 0.2, 0.2)
})

export const harbor: Model = (k, level) => {
  const size = [2.7, 3.2, 3.4][level - 1]!
  k.ground('water', size, size - 0.3)
  for (const [x, z] of [[0.9, 1], [-1.1, 0.9], [0.3, 1.15], [1.15, -0.2], [0.85, -0.9], [-0.5, 1.1]] as const) {
    k.patch(0x9bdcf4, 0.28, 0.04, (x * size) / 3.2, 0.005, (z * size) / 3.2)
  }
  if (level === 1) {
    planks(k, 0.72, 1.6, -0.35, -0.38, 'z')
    planks(k, 1.1, 0.6, 0.55, 0.1, 'x')
    posts(k, [[-0.74, -1.1], [0.04, -1.1], [-0.74, -0.4], [-0.74, 0.45], [0.04, 0.45], [1.1, -0.22], [1.1, 0.43]])
    k.at(-0.2, 0, 0.85, 0.2, () => {
      k.hull(0x9a5f33, 1.05, 0.46, 0.24)
      for (const x of [-0.2, 0.15]) k.plain(k.box(C.plank, 0.1, 0.03, 0.38, x, 0.2, 0))
      k.plain(k.tube(C.plank, 0.02, 0.02, 0.95, 0, -0.2, 0.05, 5)).rotation.x = 1.25
    })
    return
  }
  if (level === 2) {
    planks(k, 2.3, 1.05, -0.3, -0.75, 'x')
    planks(k, 0.66, 1.35, -0.85, 0.45, 'z')
    posts(k, [[-1.4, -0.25], [0.85, -0.22], [-1.2, 0.4], [-0.5, 0.4], [-1.2, 1.08], [-0.5, 1.08], [0.1, -0.22]])
    shed(k, 0.1, -0.82)
    for (const [x, z, y] of [[-1.1, -0.85, DECK], [-0.75, -0.95, DECK], [-0.95, -0.9, DECK + 0.23]] as const) k.crate(x, z, 0.95, undefined, y)
    k.at(0.55, 0, 0.62, 0.15, () => {
      k.hull(0x9a5f33, 1.35, 0.58, 0.32)
      k.tube(C.darkWood, 0.03, 0.04, 1.45, 0.05, 0.2, 0, 6)
      cloth(k, CANVAS, [0.1, 0.42, 0], [0.66, 0.44, 0.06], [0.09, 1.5, 0])
      cloth(k, 0xf6e3c0, [0.01, 0.42, 0], [0.01, 1.6, 0], [-0.58, 0.47, 0.08])
      k.flag(0xd9432f, 0.05, 1.6, 0, 0.18)
    })
    return
  }
  lighthouse(k, -1.15, -0.4)
  planks(k, 2.15, 0.95, 0.35, -0.95, 'x')
  planks(k, 0.62, 1.55, -0.45, 0.3, 'z')
  posts(k, [[0.35, -0.48], [1.35, -0.48], [-0.78, 0.55], [-0.12, 0.35], [-0.78, 1.08], [-0.12, 1.08]])
  shed(k, 0.05, -1)
  crane(k, 1, -0.95)
  ship(k, 0.72, 0.5)
}

const lighthouse = (k: BuildingKit, x: number, z: number): void => {
  for (const [rx, rz, s] of [[-1.35, -0.1, 2], [-1, 0.15, 1.5], [-1.45, 0.3, 1.5], [-0.78, -0.1, 1.3], [-1.45, -0.8, 2], [-1.2, 0.5, 1.2]] as const) k.rock(rx, rz, s)
  k.tube(0xb5b0a6, 0.52, 0.62, 0.3, x, 0, z, 10)
  k.plain(k.tube(C.grass, 0.5, 0.52, 0.04, x, 0.3, z, 10))
  k.tube(C.white, 0.27, 0.4, 1.75, x, 0.32, z, 16)
  for (const y of [0.75, 1.35]) k.plain(k.tube(0xe0674c, 0.36 - (y - 0.32) * 0.074 + 0.012, 0.4 - (y - 0.32) * 0.074 + 0.005, 0.24, x, y, z, 16))
  k.tube(0x55788c, 0.38, 0.33, 0.1, x, 2.05, z, 16)
  k.light(k.tube(0xffdf7a, 0.19, 0.19, 0.3, x, 2.15, z, 10))
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3
    k.plain(k.tube(0x55788c, 0.018, 0.018, 0.3, x + Math.sin(a) * 0.21, 2.15, z + Math.cos(a) * 0.21, 4))
  }
  k.roundRoof(C.terracotta, 0.28, 0.36, x, 2.45, z)
  k.at(x, 0.32, z, 0.3, () => k.door(0, 0.38, 0.2, 0.3, C.darkWood, true))
}

const crane = (k: BuildingKit, x: number, z: number): void => k.at(x, DECK, z, 0.3, () => {
  k.frustum(0x6a5d50, 0.42, 0.55, 0.42, 0.24, 0.24)
  k.box(0xdf9d35, 0.4, 0.3, 0.34, 0, 0.55, 0)
  const arm = k.box(0xdf9d35, 0.1, 1.15, 0.1)
  arm.geometry.translate(0, 0.575, 0)
  arm.position.set(0.1, 0.75, 0)
  arm.rotation.z = -0.5
  k.plain(k.tube(0x4a4f57, 0.014, 0.014, 0.55, 0.64, 1.18, 0, 4))
  k.box(0x4a4f57, 0.1, 0.1, 0.08, 0.64, 1.1, 0)
})

const ship = (k: BuildingKit, x: number, z: number): void => k.at(x, 0, z, 0.1, () => {
  k.hull(0x93572b, 1.6, 0.68, 0.4)
  k.box(0x93572b, 0.4, 0.24, 0.46, -0.52, 0.36, 0)
  k.box(C.plank, 0.46, 0.04, 0.5, -0.52, 0.6, 0)
  const spar = k.plain(k.tube(C.darkWood, 0.02, 0.035, 0.5, 0.85, 0.3, 0, 5))
  spar.rotation.z = -1.1
  for (const [mx, h] of [[-0.3, 1.35], [0.25, 1.5]] as const) {
    k.tube(C.darkWood, 0.028, 0.04, h, mx, 0.35, 0, 6)
    squareSail(k, 0.72, 0.5, mx + 0.04, 0.6)
    squareSail(k, 0.54, 0.4, mx + 0.04, 1.14)
  }
  k.flag(0xd9432f, 0.25, 1.82, 0, 0.2)
})
