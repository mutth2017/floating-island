import { C, type BuildingKit } from '../buildingKit'
import { FLOWERS, onSides, type Model } from './shared'

const RED = 0xdb6431

const cottage = (k: BuildingKit, roof: number, x: number, z: number, turn: number, size = 1): void => k.at(x, 0, z, turn, () => {
  k.walls(C.cream, 1.3, 0.75, 1)
  k.roof(roof, C.cream, 1.3, 0.68, 1, 0, 0.75, 0, 'x', 0.14)
  k.door(0.12, 0.5, 0.28, 0.44, C.darkWood, true)
  k.window(-0.38, 0.32, 0.5, 0.28, 0.26, { flowers: true })
  k.window(0.48, 0.34, 0.5, 0.18, 0.22)
  onSides(k, -0.65, 0.65, 0, () => {
    k.window(0, 0.32, 0, 0.3, 0.28, { flowers: true })
    k.window(0, 0.9, 0, 0.16, 0.16)
  })
  k.dormer(roof, C.cream, -0.25, 0.95, 0.42, 0.85)
  k.chimney(0.4, 1.05, -0.2, 0.5)
}, size)

const well = (k: BuildingKit, x: number, z: number): void => k.at(x, 0, z, 0, () => {
  k.tube(C.stone, 0.24, 0.26, 0.26, 0, 0, 0, 12)
  k.plain(k.tube(0x2f7fa8, 0.17, 0.17, 0.02, 0, 0.255, 0, 12))
  for (const px of [-0.22, 0.22]) k.box(C.darkWood, 0.05, 0.62, 0.05, px, 0, 0)
  k.roof(C.teal, C.wood, 0.46, 0.18, 0.36, 0, 0.6, 0, 'x', 0.05)
})

const windmill = (k: BuildingKit, x: number, z: number): void => k.at(x, 0, z, 0, () => {
  k.tube(C.cream, 0.34, 0.52, 1.75, 0, 0, 0, 12)
  k.tube(C.darkStone, 0.53, 0.56, 0.14, 0, 0, 0, 12)
  k.roundRoof(C.teal, 0.44, 0.62, 0, 1.75, 0)
  k.door(0, 0.48, 0.24, 0.36, C.darkWood, true)
  k.window(0, 0.95, 0.4, 0.16, 0.18)
  const hub = k.tube(C.darkWood, 0.08, 0.08, 0.4, 0, 0, 0.45, 8)
  hub.rotation.x = Math.PI / 2
  hub.position.y = 1.7
  for (let i = 0; i < 4; i++) {
    const part = (color: number, w: number, h: number, dx: number, dy: number, at: number) => {
      const mesh = k.box(color, w, h, 0.03)
      mesh.geometry.translate(dx, dy + h / 2, 0)
      mesh.position.set(0, 1.7, at)
      mesh.rotation.z = Math.PI / 5 + (i * Math.PI) / 2
      return mesh
    }
    part(0xfff1d6, 0.26, 0.78, 0.1, 0.22, 0.6)
    k.plain(part(C.wood, 0.05, 1.04, 0, 0, 0.63))
    for (let bar = 0; bar < 4; bar++) k.plain(part(C.wood, 0.26, 0.025, 0.1, 0.3 + bar * 0.2, 0.62))
    k.plain(part(C.wood, 0.03, 0.78, 0.22, 0.22, 0.62))
  }
})

export const village: Model = (k, level) => {
  const size = [2.6, 3.2, 3.4][level - 1]!
  k.ground('grass', size, size - 0.2)
  if (level === 1) {
    k.patch(C.sand, 0.42, 0.75, 0.15, 0.006, 0.82)
    cottage(k, RED, 0, -0.2, 0, 1.25)
    k.fence(-0.75, 1.08, 0.85)
    k.fence(0.85, 1.08, 0.65)
    k.fence(1.18, 0.35, 1.2, Math.PI / 2)
    k.bush(-1.05, 0.6, 1.2)
    k.bush(1, -0.7, 1.2)
    k.bed(0.72, 0.72, 0.5, 0.28, FLOWERS)
    return
  }
  if (level === 2) {
    k.patch(C.sand, 0.5, 1.5, 0, 0.006, 0.7)
    cottage(k, RED, -0.72, -0.5, 0.15, 1.12)
    cottage(k, C.teal, 0.82, -0.35, -0.2, 0.95)
    well(k, -0.2, 0.75)
    k.bed(0.95, 0.85, 0.85, 0.5)
    k.fence(-1, 1.35, 0.9)
    k.fence(1, 1.35, 0.9)
    k.bush(-1.3, 0.55, 1.2)
    k.roundTree(0.15, -1.15, 1.2)
    return
  }
  k.disc(C.sand, 0.75, 0.55, 0, 0.008, 0.35)
  k.patch(C.sand, 0.5, 1.1, 0, 0.006, 1)
  cottage(k, RED, -1.02, 0.2, 0.5, 0.85)
  cottage(k, C.straw, -0.45, -0.98, 0.1, 0.98)
  cottage(k, C.teal, 1.08, 0.35, -0.5, 0.82)
  windmill(k, 0.9, -0.95)
  k.bed(0.05, 1.1, 0.75, 0.4)
  k.fence(-1.05, 1.42, 1)
  k.fence(1.05, 1.42, 1)
  for (const [x, z] of [[0.2, -0.5], [1.5, -0.35], [-1.45, -0.5], [0.5, 0.75]] as const) k.bush(x, z, 1)
}
