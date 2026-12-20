import * as THREE from 'three'
import { C, type BuildingKit } from '../buildingKit'
import { BLUE_CLOTH, FRUIT, RED_CLOTH, YELLOW_CLOTH, type Model } from './shared'

const stall = (k: BuildingKit, cloth: readonly [number, number], x: number, z: number, turn = 0, size = 1): void => k.at(x, 0, z, turn, () => {
  for (const dx of [-0.58, 0.58]) {
    k.box(C.darkWood, 0.08, 1.28, 0.08, dx, 0, -0.32)
    k.box(C.darkWood, 0.08, 1, 0.08, dx, 0, 0.2)
  }
  k.box(C.wood, 1.08, 0.36, 0.5, 0, 0, 0.3)
  for (let i = 0; i < 3; i++) {
    const x0 = -0.36 + i * 0.36
    k.box(C.plank, 0.34, 0.1, 0.46, x0, 0.36, 0.33).rotation.x = 0.18
    for (const dx of [-0.08, 0.08]) for (const dz of [-0.1, 0.06, 0.2]) {
      k.plain(k.ball(FRUIT[i]!, 0.075, x0 + dx, 0.44 - dz * 0.18, 0.33 + dz, 1))
    }
  }
  k.awning(cloth, 1.35, 0.85, 0, 1.38, -0.45, 0.3)
}, size)

export const market: Model = (k, level) => {
  const w = [2.5, 3.1, 3.3][level - 1]!
  k.ground('dirt', w, w - 0.25)
  for (const [x, z, s] of [[-0.8, 0.8, 0.14], [0.6, 0.95, 0.1], [0.2, 0.75, 0.08], [0.9, -0.8, 0.12]] as const) k.disc(0xd9b87c, s * 1.4, s, x, 0.006, z)
  if (level === 1) {
    stall(k, RED_CLOTH, -0.05, -0.35, 0, 1.25)
    k.crate(-0.85, 0.82, 1, FRUIT[0])
    k.crate(0.6, 0.88, 1, FRUIT[1])
    k.barrel(1, 0.15, 1.1)
    return
  }
  if (level === 2) {
    stall(k, RED_CLOTH, 0, -0.95)
    stall(k, BLUE_CLOTH, -0.92, 0.1, 0.5, 0.95)
    stall(k, YELLOW_CLOTH, 0.95, 0.1, -0.5, 0.95)
    k.crate(-0.2, 0.95, 1.1, FRUIT[1])
    k.crate(0.25, 1.05, 1.1, FRUIT[2])
    k.crate(0, 0.62, 1, FRUIT[3])
    k.barrel(1.2, 1.1, 1)
    k.barrel(-1.25, 1.1, 1)
    for (const x of [-1.42, 0, 1.42]) k.box(C.darkWood, 0.08, 1.75, 0.08, x, 0, -1.32)
    k.lights(-1.42, -1.32, 0, -1.32, 1.75)
    k.lights(0, -1.32, 1.42, -1.32, 1.75)
    return
  }
  hall(k)
  // Side stall and goods in front
  k.awning(RED_CLOTH, 1, 0.5, 1.1, 1, 0.75, 0.3)
  for (const x of [0.65, 1.55]) k.box(C.darkWood, 0.07, 0.72, 0.07, x, 0, 1.2)
  k.box(C.wood, 0.95, 0.34, 0.4, 1.1, 0, 1.15)
  for (let i = 0; i < 5; i++) k.plain(k.ball(FRUIT[i % 3]!, 0.1, 0.75 + i * 0.17, 0.29, 1.28, 1))
  k.crate(-1.25, 0.95, 1.2, FRUIT[0])
  k.crate(-0.8, 1.2, 1.1, FRUIT[1])
  k.barrel(-0.25, 1.2, 1.15)
  k.barrel(0.15, 1.25, 1)
  for (const x of [-1.5, 1.5]) k.box(C.darkWood, 0.08, 1.5, 0.08, x, 0, 0.6)
  k.lights(-1.5, 0.6, -1.05, 0.6, 1.5, 2)
  k.lights(1.05, 0.6, 1.5, 0.6, 1.5, 2)
}

/** Open hall under a striped barrel roof */
const hall = (k: BuildingKit): void => k.at(0, 0, -0.35, 0, () => {
  const r = 1.02
  const length = 2.2
  const stripes = 9
  const arch = (outer: number, inner: number, depth: number, color: number, z: number) => {
    const shape = new THREE.Shape()
    shape.absarc(0, 0, outer, 0, Math.PI, false)
    shape.absarc(0, 0, inner, Math.PI, 0, true)
    const mesh = k.add(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 14 }), color, 0, 1.12, z)
    mesh.scale.y = 0.82
    return mesh
  }
  for (const x of [-r, r]) {
    for (const z of [-0.98, 0, 0.98]) k.box(C.darkWood, 0.14, 1.1, 0.14, x, 0, z)
    k.box(C.darkWood, 0.14, 0.12, length, x, 1.06, 0)
  }
  for (let i = 0; i < stripes; i++) k.plain(arch(r + 0.13, r + 0.03, length / stripes, RED_CLOTH[i % 2]!, -length / 2 + (i * length) / stripes))
  for (const z of [-length / 2 - 0.04, length / 2 - 0.02]) arch(r + 0.18, r - 0.02, 0.08, C.wood, z)
  k.box(C.wood, 2 * r, 0.1, 0.1, 0, 1.06, length / 2)
  for (const turn of [-0.8, 0, 0.8]) {
    const ray = k.plain(k.box(C.wood, 0.07, r * 0.84, 0.07))
    ray.geometry.translate(0, r * 0.42, 0)
    ray.position.set(0, 1.12, length / 2)
    ray.rotation.z = turn
  }
  k.coin(0.2, 0, 1.2, length / 2 + 0.08)
  for (const [x, z, fruit] of [[-0.5, 0.45, 0], [0.5, 0.45, 2], [-0.5, -0.35, 1], [0.5, -0.35, 3]] as const) k.crate(x, z, 1.3, FRUIT[fruit])
  k.lights(-r, length / 2, r, length / 2, 1.1, 5)
})
