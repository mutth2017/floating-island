import * as THREE from 'three'
import { bake } from './bake'
import { Kit } from './kit'

const INK = 0x2b2230
const CREAM = 0xfff3e0
const PINK = 0xf59ab5
const GOLD = 0xf8c537

interface Look {
  fur: number
  belly: number
  ears: 'pointed' | 'round' | 'long' | 'none'
  inner?: number
  eyes?: number
  nose?: number
  /** Width of the body, 1 is normal */
  width?: number
  muzzle?: number
}

const HEAD_Y = 0.98
const HEAD_Z = 0.16

/** Big head, small body, short legs. Everything is measured from this. */
function pet(k: Kit, look: Look): void {
  const { fur, belly, width = 1 } = look
  for (const x of [-0.2, 0.2]) for (const z of [-0.2, 0.26]) k.tube(fur, 0.1, 0.11, 0.24, x * width, 0, z, 7)
  k.ball(fur, 0.4, 0, 0.12, 0, 1).scale.set(0.95 * width, 0.9, 1.05)
  k.ball(belly, 0.3, 0, 0.16, 0.2, 1).scale.set(0.95 * width, 0.95, 0.8)
  k.ball(fur, 0.46, 0, HEAD_Y - 0.46, HEAD_Z, 1).scale.set(1.08, 0.95, 0.95)
  k.ball(look.muzzle ?? belly, 0.17, 0, HEAD_Y - 0.3, HEAD_Z + 0.36, 1).scale.set(1.25, 0.8, 0.8)
  k.ball(look.nose ?? INK, 0.055, 0, HEAD_Y - 0.1, HEAD_Z + 0.48, 1)
  for (const x of [-0.2, 0.2]) {
    k.ball(look.eyes ?? INK, 0.085, x, HEAD_Y - 0.03, HEAD_Z + 0.37, 1)
    if (look.eyes) k.ball(INK, 0.05, x, HEAD_Y, HEAD_Z + 0.43, 1)
    k.ball(0xffffff, 0.028, x + 0.03, HEAD_Y + 0.07, HEAD_Z + 0.47, 1)
    k.ball(PINK, 0.07, x * 1.65, HEAD_Y - 0.17, HEAD_Z + 0.32, 1).scale.z = 0.5
  }
  if (look.ears === 'none') return
  for (const side of [-1, 1]) {
    if (look.ears === 'pointed') {
      k.cone(fur, 0.17, 0.32, side * 0.28, HEAD_Y + 0.28, HEAD_Z, 4).rotation.z = -side * 0.25
      k.cone(look.inner ?? PINK, 0.09, 0.2, side * 0.28, HEAD_Y + 0.31, HEAD_Z + 0.09, 4).rotation.z = -side * 0.25
    } else if (look.ears === 'round') {
      k.ball(fur, 0.15, side * 0.33, HEAD_Y + 0.2, HEAD_Z, 1)
      k.ball(look.inner ?? PINK, 0.09, side * 0.33, HEAD_Y + 0.25, HEAD_Z + 0.1, 1)
    } else {
      const ear = k.ball(fur, 0.15, side * 0.17, HEAD_Y + 0.5, HEAD_Z - 0.05, 1)
      ear.scale.set(0.75, 2.5, 0.6)
      ear.rotation.z = -side * 0.16
      const inner = k.ball(look.inner ?? PINK, 0.1, side * 0.17, HEAD_Y + 0.55, HEAD_Z + 0.03, 1)
      inner.scale.set(0.65, 2.6, 0.5)
      inner.rotation.z = -side * 0.16
    }
  }
}

function tail(k: Kit, color: number, size: number, tip = color): void {
  k.tube(color, 0.07 * size, 0.08 * size, 0.42 * size, 0, 0.4, -0.5, 6).rotation.x = -0.6
  k.ball(tip, 0.11 * size, 0, 0.4 + 0.36 * size, -0.5 - 0.14 * size, 1)
}

function star(k: Kit, size: number, x: number, y: number, z: number): THREE.Mesh {
  const points = Array.from({ length: 10 }, (_, i) => {
    const r = i % 2 ? size * 0.45 : size
    const angle = (i * Math.PI) / 5
    return new THREE.Vector2(Math.sin(angle) * r, Math.cos(angle) * r)
  })
  return k.add(new THREE.ExtrudeGeometry(new THREE.Shape(points), { depth: size * 0.4, bevelEnabled: false }), GOLD, x, y, z)
}

/** Stripes over the top of the head and the back */
function stripes(k: Kit, color: number): void {
  for (const x of [-0.13, 0, 0.13]) k.box(color, 0.06, 0.2, 0.06, x, HEAD_Y + 0.22, HEAD_Z + 0.3).rotation.x = -0.75
  for (const z of [-0.28, -0.08]) k.box(color, 0.62, 0.08, 0.08, 0, 0.76, z)
}

const ANIMALS: Record<string, (k: Kit) => void> = {
  orange_cat(k) {
    pet(k, { fur: 0xf58a2c, belly: CREAM, ears: 'pointed', nose: 0xe0637f })
    stripes(k, 0xd2661a)
    tail(k, 0xf58a2c, 1.1, CREAM)
  },
  fat_hamster(k) {
    pet(k, { fur: 0xe3ab6b, belly: 0xffffff, ears: 'round', width: 1.45, nose: 0xe0637f })
    for (const x of [-0.36, 0.36]) k.ball(0xffffff, 0.19, x, HEAD_Y - 0.4, HEAD_Z + 0.2, 1) // full cheeks
    k.cone(0x4a3a2a, 0.09, 0.24, 0, 0.42, 0.58, 6) // sunflower seed
  },
  shiba_puppy(k) {
    pet(k, { fur: 0xe8963f, belly: 0xfff6e6, ears: 'pointed', inner: 0xfff6e6 })
    for (const x of [-0.17, 0.17]) k.ball(0xfff6e6, 0.06, x, HEAD_Y + 0.17, HEAD_Z + 0.36, 1)
    const curl = k.add(new THREE.TorusGeometry(0.14, 0.08, 6, 10), 0xe8963f, 0, 0.82, -0.42)
    curl.rotation.y = Math.PI / 2
    k.tube(0xd93a3a, 0.3, 0.32, 0.09, 0, 0.6, 0.08, 10)
  },
  ridgeback_puppy(k) {
    pet(k, { fur: 0xa9552a, belly: 0xd08a56, ears: 'pointed', inner: 0x7a3a1c, muzzle: 0x4a2a1c })
    for (let i = 0; i < 4; i++) k.cone(0x5e2d14, 0.08, 0.16, 0, 0.82 - i * 0.04, -0.06 - i * 0.12, 4) // the ridge
    const t = k.tube(0xa9552a, 0.035, 0.07, 0.62, 0, 0.5, -0.5, 6)
    t.rotation.x = -0.35
    k.tube(0x2f7fd0, 0.3, 0.32, 0.09, 0, 0.6, 0.08, 10)
  },
  pastel_rabbit(k) {
    pet(k, { fur: 0xf7c6dc, belly: 0xffffff, ears: 'long', inner: 0xf08bb0, nose: 0xe0637f })
    k.ball(0xffffff, 0.16, 0, 0.35, -0.5, 1)
    k.ball(0xb9a5ee, 0.1, 0.3, HEAD_Y + 0.24, HEAD_Z + 0.16, 1) // a flower by the ear
    k.ball(0xfff0a8, 0.06, 0.3, HEAD_Y + 0.28, HEAD_Z + 0.26, 1)
  },
  grey_wolf(k) {
    pet(k, { fur: 0x7d8796, belly: 0xe8ecf1, ears: 'pointed', inner: 0x4c5563, eyes: 0xf8c537 })
    for (const x of [-0.42, 0.42]) k.cone(0xe8ecf1, 0.16, 0.34, x, HEAD_Y - 0.36, HEAD_Z + 0.1, 4).rotation.z = x > 0 ? -2.2 : 2.2
    const bushy = k.ball(0x7d8796, 0.2, 0, 0.36, -0.62, 1)
    bushy.scale.set(0.9, 0.9, 1.7)
    bushy.rotation.x = 0.5
    k.ball(0xe8ecf1, 0.13, 0, 0.62, -0.86, 1)
  },
  white_tiger(k) {
    pet(k, { fur: 0xf8f8fb, belly: 0xffffff, ears: 'round', inner: 0xc9ced8, eyes: 0x58b7f0, nose: 0xf07f9b, width: 1.1 })
    stripes(k, 0x3a3f4d)
    for (const side of [-1, 1]) for (const dy of [0, 0.13]) k.box(0x3a3f4d, 0.16, 0.05, 0.06, side * 0.42, HEAD_Y - 0.16 + dy, HEAD_Z + 0.24).rotation.y = side * 0.9
    tail(k, 0xf8f8fb, 1.2, 0x3a3f4d)
  },
  star_cat(k) {
    pet(k, { fur: 0x5a49b8, belly: 0x9f8fec, ears: 'pointed', inner: 0x9f8fec, eyes: GOLD, nose: 0xf59ab5 })
    star(k, 0.15, 0, HEAD_Y + 0.22, HEAD_Z + 0.32).rotation.x = -0.45
    for (const [x, y, z] of [[0.36, 0.5, 0.1], [-0.38, 0.62, -0.1]] as const) star(k, 0.1, x, y, z).rotation.y = x > 0 ? 1.3 : -1.3
    tail(k, 0x5a49b8, 1.2)
    star(k, 0.2, 0, 1.02, -0.72)
  },
  emerald_dragon(k) {
    pet(k, { fur: 0x22b573, belly: 0xfdf0a6, ears: 'none', eyes: 0xff8a3c, muzzle: 0x5fd99c })
    for (const side of [-1, 1]) {
      k.cone(GOLD, 0.08, 0.34, side * 0.22, HEAD_Y + 0.3, HEAD_Z - 0.06, 6).rotation.z = -side * 0.35
      k.cone(0x5fd99c, 0.13, 0.26, side * 0.48, HEAD_Y - 0.05, HEAD_Z - 0.04, 4).rotation.z = -side * 1.3
      const wing = k.cone(0x7fe8b8, 0.34, 0.75, side * 0.6, 0.5, -0.2, 3)
      wing.scale.z = 0.18
      wing.rotation.z = -side * 0.85
    }
    for (let i = 0; i < 4; i++) k.cone(GOLD, 0.08, 0.18, 0, 0.82 - i * 0.07, -0.1 - i * 0.14, 4)
    k.tube(0x22b573, 0.07, 0.17, 0.6, 0, 0.08, -0.6, 6).rotation.x = -1.2
    k.cone(GOLD, 0.15, 0.22, 0, 0.36, -0.94, 4).rotation.x = -0.9
  },
  baby_phoenix(k) {
    const RED = 0xe8452c
    const ORANGE = 0xff8a2a
    for (const x of [-0.14, 0.14]) k.tube(GOLD, 0.04, 0.05, 0.22, x, 0, 0.05, 6)
    k.ball(RED, 0.42, 0, 0.14, 0, 1).scale.set(1, 1, 1.05)
    k.ball(0xffd25a, 0.32, 0, 0.2, 0.18, 1).scale.z = 0.85
    k.ball(ORANGE, 0.4, 0, HEAD_Y - 0.36, HEAD_Z, 1)
    k.cone(GOLD, 0.11, 0.24, 0, HEAD_Y - 0.12, HEAD_Z + 0.46, 4).rotation.x = Math.PI / 2
    for (const x of [-0.18, 0.18]) {
      k.ball(INK, 0.085, x, HEAD_Y, HEAD_Z + 0.31, 1)
      k.ball(0xffffff, 0.028, x + 0.03, HEAD_Y + 0.1, HEAD_Z + 0.39, 1)
      k.ball(PINK, 0.07, x * 1.6, HEAD_Y - 0.12, HEAD_Z + 0.25, 1).scale.z = 0.5
    }
    ;[[-0.14, ORANGE, 0.3], [0, 0xffd25a, 0.46], [0.14, RED, 0.3]].forEach(([x, c, h]) =>
      k.cone(c!, 0.09, h!, x!, HEAD_Y + 0.28, HEAD_Z - 0.02, 5).rotation.z = -x! * 2.5)
    for (const side of [-1, 1]) {
      const wing = k.cone(ORANGE, 0.26, 0.7, side * 0.52, 0.3, -0.04, 4)
      wing.scale.z = 0.35
      wing.rotation.z = -side * 0.7
    }
    ;[[-0.2, RED, 0.75], [0, 0xffd25a, 1], [0.2, ORANGE, 0.75]].forEach(([x, c, h]) => {
      const feather = k.cone(c!, 0.13, h!, x!, 0.3, -0.62, 5)
      feather.rotation.x = -0.75
      feather.rotation.z = -x! * 1.6
    })
  },
}

export const ANIMAL_MODEL_IDS = Object.keys(ANIMALS)

export function createAnimal(animalId: string): THREE.Mesh {
  const kit = new Kit()
  ANIMALS[animalId]!(kit)
  return bake(kit.group)
}
