import type * as THREE from 'three'
import { AnimalKit, Blob, front, type Vec } from './animalKit'
import { bakeDetailed } from './bakeDetailed'

const INK = 0x3a241c
const WHITE = 0xffffff
const CREAM = 0xfff0d8
const BLUSH = 0xf9a99b
const PINK = 0xf2a2a4
const GOLD = 0xf2c04a

const SIDES = [-1, 1] as const
const mirror = (side: number, [x, y, z]: Vec): Vec => [x * side, y, z]

// ---- Faces ----

interface Eyes {
  iris: number
  /** Distance from the middle, and height, on the head */
  x?: number
  y?: number
  size?: number
}

function eyes(k: AnimalKit, head: Blob, { iris, x = 0.43, y = -0.06, size = 1.15 }: Eyes): void {
  for (const side of SIDES) {
    const at = (dx: number, dy: number) => front(side * x + dx * size, y + dy * size)
    k.spot(head, at(0, 0), 0.165 * size, 0.2 * size, INK, 3)
    k.spot(head, at(0, -0.015), 0.135 * size, 0.165 * size, iris, 4)
    k.spot(head, at(0, 0.01), 0.095 * size, 0.125 * size, INK, 5)
    // Both lights on the same side, as from one window
    k.spot(head, at(-0.045, 0.08), 0.055 * size, 0.06 * size, WHITE, 6)
    k.spot(head, at(0.05, -0.08), 0.028 * size, 0.03 * size, WHITE, 6)
  }
}

function blush(k: AnimalKit, head: Blob, color = BLUSH, x = 0.68, y = -0.36): void {
  for (const side of SIDES) k.spot(head, front(side * x, y), 0.13, 0.08, color, 2)
}

/** Small nose with a "w" mouth under it */
function smile(k: AnimalKit, on: Blob, nose: number, y = -0.3, size = 1): void {
  k.spot(on, front(0, y), 0.06 * size, 0.042 * size, nose, 5)
  for (const side of SIDES) {
    k.stripe(on, [front(0, y - 0.06 * size), front(side * 0.06 * size, y - 0.14 * size), front(side * 0.15 * size, y - 0.1 * size)], 0.03 * size, INK, 4)
  }
}

function whiskers(k: AnimalKit, color: number, y: number, z: number, x = 0.42): void {
  for (const side of SIDES) for (const dy of [-0.05, 0.02]) {
    const hair = k.limb(color, [[side * x, y + dy, z], [side * (x + 0.26), y + dy * 2.2, z - 0.04]], [0.007, 0.003], { sides: 4, steps: 2 })
    hair.userData.noInk = true
  }
}

// ---- Ears ----

function pointedEars(k: AnimalKit, color: number, inner: number, size = 1, spread = 0.3): void {
  for (const side of SIDES) {
    const tip = (h: number, out: number, z: number): Vec => [side * (spread + out), 1.28 + h * size, 0.12 + z]
    k.limb(color, [tip(0, 0, 0), tip(0.16, 0.05, 0), tip(0.36, 0.1, -0.01)], [0.19 * size, 0.14 * size, 0.025], { flatten: 0.5, steps: 5 })
    const pink = k.limb(inner, [tip(0.03, 0.005, 0.07), tip(0.15, 0.05, 0.06), tip(0.28, 0.085, 0.025)], [0.12 * size, 0.085 * size, 0.015], { flatten: 0.35, steps: 4 })
    pink.userData.noInk = true
  }
}

function roundEars(k: AnimalKit, color: number, inner: number, r = 0.15, rim = color): void {
  for (const side of SIDES) {
    k.oval(rim, [side * 0.39, 1.38, 0.1], [r, r * 1.05, r * 0.55])
    k.oval(inner, [side * 0.385, 1.375, 0.1 + r * 0.32], [r * 0.66, r * 0.7, r * 0.4]).userData.noInk = true
  }
}

// ---- Standing pets: big head, small body, short legs ----

interface Look {
  fur: number
  belly: number
  paws: number
}

const HEAD: Vec = [0, 1.02, 0.2]

function standing(k: AnimalKit, { fur, belly, paws }: Look): { head: Blob; trunk: Blob } {
  const head = new Blob(HEAD, [0.5, 0.43, 0.42], 0.1)
  const trunk = new Blob([0, 0.5, -0.16], [0.27, 0.26, 0.42])
  for (const x of [-0.15, 0.15]) for (const z of [0.1, -0.4]) {
    k.limb(fur, [[x, 0.45, z], [x, 0.14, z + 0.01]], [0.13, 0.095], { steps: 3 })
    k.oval(paws, [x, 0.075, z + 0.04], [0.11, 0.08, 0.135], 12)
  }
  k.body(trunk, fur)
  k.oval(belly, [0, 0.53, 0.12], [0.2, 0.25, 0.17], 16)
  k.body(head, fur, 26)
  return { head, trunk }
}

/** Tail from the back, up and over. Returns its course, for bands. */
const TAIL: readonly Vec[] = [[0, 0.58, -0.5], [0.16, 0.66, -0.7], [0.34, 0.88, -0.76], [0.36, 1.1, -0.7]]

function stripes(k: AnimalKit, head: Blob, trunk: Blob, color: number, width: number): void {
  for (const [x, low, high] of [[0, 0.5, 0.93], [-0.2, 0.52, 0.86], [0.2, 0.52, 0.86]] as const) {
    k.stripe(head, [front(x * 0.85, low), front(x, (low + high) / 2), front(x * 1.1, high)], width, color, 2)
  }
  for (const side of SIDES) {
    for (const y of [-0.24, 0.02]) k.stripe(head, [mirror(side, [0.78, y, 0.6]), mirror(side, [0.95, y + 0.05, 0.25]), mirror(side, [1, y + 0.12, -0.15])], width, color, 2)
    for (const z of [-0.62, -0.25, 0.12]) k.stripe(trunk, [mirror(side, [0.1, 1, z]), mirror(side, [0.75, 0.7, z]), mirror(side, [1, 0.02, z - 0.05])], width * 1.5, color, 2)
  }
  // Back of the head
  for (const y of [0.55, 0.2]) k.stripe(head, [[-0.55, y, -0.8], [0, y + 0.15, -1], [0.55, y, -0.8]], width, color, 2)
}

function dogMuzzle(k: AnimalKit, color: number, size = 1): void {
  const muzzle = new Blob([0, 0.9, 0.56], [0.19 * size, 0.13 * size, 0.14 * size])
  k.body(muzzle, color, 16).userData.noInk = true
  k.oval(INK, [0, 0.965, 0.56 + 0.125 * size], [0.07, 0.05, 0.04], 10).userData.noInk = true
  k.spot(muzzle, front(-0.1, 0.62), 0.07, 0.04, WHITE, 8)
  for (const side of SIDES) {
    k.stripe(muzzle, [front(0, 0.1), front(side * 0.12, -0.25), front(side * 0.5, -0.12)], 0.09, INK, 2)
  }
}

// ---- The collection ----

const ANIMALS: Record<string, (k: AnimalKit) => void> = {
  orange_cat(k) {
    const FUR = 0xffb45a
    const DARK = 0xe58a35
    const { head, trunk } = standing(k, { fur: FUR, belly: CREAM, paws: CREAM })
    k.spot(head, front(0, -0.62), 0.62, 0.42, CREAM, 1)
    stripes(k, head, trunk, DARK, 0.09)
    eyes(k, head, { iris: 0x8a6a2c })
    blush(k, head)
    smile(k, head, 0xe9808a)
    whiskers(k, 0x9a5a2c, 0.86, 0.46)
    pointedEars(k, FUR, PINK)
    k.limb(FUR, TAIL, [0.08, 0.075, 0.08, 0.08])
    for (const part of [[0.3, 0.4], [0.52, 0.62]] as const) k.limb(DARK, TAIL, [0.088, 0.083, 0.088, 0.088], { part, steps: 2 })
    k.limb(CREAM, TAIL, [0.09, 0.086, 0.09, 0.09], { part: [0.8, 1], steps: 4 })
    k.oval(CREAM, [0.36, 1.1, -0.7], [0.09, 0.09, 0.09], 10)
  },

  fat_hamster(k) {
    const FUR = 0xf5c078
    const trunk = new Blob([0, 0.5, -0.05], [0.5, 0.48, 0.43], 0.14)
    const head = new Blob([0, 1.02, 0.08], [0.5, 0.4, 0.4], 0.18)
    k.body(trunk, FUR, 24)
    k.spot(trunk, front(0, -0.12), 0.62, 0.72, 0xfffaf0, 1)
    k.body(head, FUR, 26)
    k.spot(head, front(0, -0.5), 0.72, 0.4, 0xfffaf0, 1)
    k.stripe(head, [front(0, 0.5), front(0, 0.75), front(0, 0.97)], 0.13, 0xcf9248, 2)
    eyes(k, head, { iris: 0x5a3a24, x: 0.4, y: 0.03, size: 0.95 })
    blush(k, head, 0xf98f82, 0.66, -0.26)
    smile(k, head, 0xe9808a, -0.2)
    for (const side of SIDES) k.spot(head, front(side * 0.022, -0.39), 0.02, 0.035, WHITE, 6)
    whiskers(k, 0x9a6a3c, 0.94, 0.36, 0.44)
    roundEars(k, FUR, PINK, 0.14)
    // Paws around a sunflower seed
    k.oval(0x4a3a30, [0, 0.58, 0.47], [0.11, 0.17, 0.07], 12)
    const seed = new Blob([0, 0.58, 0.47], [0.11, 0.17, 0.07])
    for (const x of [-0.45, 0, 0.45]) k.stripe(seed, [front(x * 0.6, -0.75), front(x, 0), front(x * 0.4, 0.85)], 0.16, 0xd8c8a8, 1)
    for (const side of SIDES) {
      k.limb(FUR, [[side * 0.42, 0.66, 0.15], [side * 0.32, 0.56, 0.36], [side * 0.18, 0.57, 0.45]], [0.11, 0.1, 0.07], { steps: 5 })
      k.oval(PINK, [side * 0.13, 0.57, 0.5], [0.06, 0.055, 0.05], 10)
      k.oval(PINK, [side * 0.24, 0.08, 0.25], [0.14, 0.08, 0.18], 12)
    }
    k.oval(FUR, [0, 0.2, -0.5], [0.07, 0.07, 0.08], 10)
  },

  shiba_puppy(k) {
    const FUR = 0xf9b25c
    const { head } = standing(k, { fur: FUR, belly: CREAM, paws: CREAM })
    k.spot(head, front(0, -0.62), 0.8, 0.46, CREAM, 1)
    for (const side of SIDES) k.spot(head, front(side * 0.36, 0.3), 0.1, 0.065, CREAM, 2, side * 0.3)
    eyes(k, head, { iris: 0x5a3a24, y: -0.02, size: 1 })
    blush(k, head)
    dogMuzzle(k, CREAM)
    pointedEars(k, FUR, CREAM, 0.95)
    // Red collar with a gold tag
    k.limb(0xc93a32, Array.from({ length: 9 }, (_, i): Vec => {
      const a = (i / 8) * Math.PI * 2
      return [Math.sin(a) * 0.27, 0.665 - Math.cos(a) * 0.035, 0.05 + Math.cos(a) * 0.27]
    }), [0.045, 0.045], { steps: 22, sides: 6 })
    k.oval(GOLD, [0, 0.54, 0.34], [0.065, 0.065, 0.035], 12)
    // Curled tail
    const curl: Vec[] = Array.from({ length: 8 }, (_, i): Vec => {
      const a = -0.6 + i * 0.75
      const r = 0.2 - i * 0.017
      return [0.14 + i * 0.03, 0.86 - Math.cos(a) * r, -0.56 - Math.sin(a) * r]
    })
    k.limb(FUR, [[0, 0.6, -0.45], ...curl], [0.09, 0.11, 0.12, 0.11, 0.08], { steps: 18 })
    k.limb(CREAM, [[0, 0.6, -0.45], ...curl], [0.095, 0.115, 0.125, 0.115, 0.085], { part: [0.72, 1], steps: 6 })
  },

  ridgeback_puppy(k) {
    const FUR = 0xc07f4a
    const DARK = 0x7c4826
    const { head, trunk } = standing(k, { fur: FUR, belly: 0xc08550, paws: 0x9a5f33 })
    k.spot(head, front(0, -0.45), 0.36, 0.3, 0x8a5430, 1)
    for (const side of SIDES) k.spot(head, front(side * 0.36, 0.26), 0.07, 0.045, 0xd09860, 2)
    eyes(k, head, { iris: 0x6a4020, y: -0.04, size: 1.05 })
    dogMuzzle(k, 0x70432a, 1.08)
    // Ears folded over
    for (const side of SIDES) {
      k.limb(FUR, [[side * 0.28, 1.36, 0.1], [side * 0.44, 1.46, 0.12], [side * 0.58, 1.36, 0.2], [side * 0.6, 1.18, 0.26]], [0.09, 0.13, 0.12, 0.03], { flatten: 0.5, steps: 9 })
    }
    // The ridge: hair that grows the other way along the back
    k.stripe(trunk, [[0, 0.9, 0.5], [0, 1, 0], [0, 0.8, -0.75]], 0.26, DARK, 2)
    for (let i = 0; i < 6; i++) {
      const z = -0.12 - i * 0.07
      k.limb(DARK, [[0, 0.74 - i * i * 0.004, z], [0, 0.85 - i * i * 0.004, z + 0.07]], [0.055, 0.01], { steps: 2, sides: 6 }).userData.noInk = true
    }
    k.limb(FUR, [[0, 0.56, -0.5], [0.1, 0.66, -0.7], [0.28, 0.82, -0.76], [0.34, 1, -0.7]], [0.07, 0.05, 0.04, 0.02])
  },

  pastel_rabbit(k) {
    const FUR = 0xffcdd6
    const trunk = new Blob([0, 0.46, -0.06], [0.35, 0.4, 0.34], 0.2)
    const head = new Blob([0, 1.04, 0.1], [0.45, 0.42, 0.4], 0.08)
    k.body(trunk, FUR)
    k.spot(trunk, front(0, 0.1), 0.42, 0.6, 0xfff5f3, 1)
    k.body(head, FUR, 26)
    eyes(k, head, { iris: 0x7a3a48, y: -0.06, size: 1.1 })
    blush(k, head, 0xf98f9b)
    smile(k, head, 0xe9708a, -0.26)
    for (const side of SIDES) {
      // Long hanging ears
      const ear: Vec[] = [[side * 0.2, 1.4, 0.04], [side * 0.46, 1.36, 0.08], [side * 0.6, 1.02, 0.14], [side * 0.64, 0.68, 0.18]]
      k.limb(FUR, ear, [0.08, 0.14, 0.16, 0.09], { flatten: 0.5, steps: 12 })
      k.limb(0xf597a8, ear.map(([x, y, z]): Vec => [x, y, z + 0.055]), [0.02, 0.08, 0.1, 0.04], { flatten: 0.4, steps: 10, part: [0.35, 0.96] })
      k.limb(FUR, [[side * 0.28, 0.66, 0.16], [side * 0.22, 0.52, 0.3], [side * 0.12, 0.5, 0.36]], [0.09, 0.08, 0.07], { steps: 5 })
      k.oval(FUR, [side * 0.28, 0.2, 0.08], [0.17, 0.2, 0.24], 14)
      k.oval(0xfdd3da, [side * 0.22, 0.06, 0.28], [0.12, 0.065, 0.18], 12)
    }
    k.oval(WHITE, [0, 0.3, -0.45], [0.14, 0.14, 0.13], 12)
    // Flower by the ear
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2
      k.oval(0xffdf76, [0.26 + Math.sin(a) * 0.075, 1.43 + Math.cos(a) * 0.075, 0.3], [0.055, 0.055, 0.03], 8)
    }
    k.oval(0xe89a2c, [0.26, 1.43, 0.33], [0.04, 0.04, 0.025], 8).userData.noInk = true
  },

  grey_wolf(k) {
    const FUR = 0xb4b7bc
    const LIGHT = 0xf3f1ec
    const { head } = standing(k, { fur: FUR, belly: LIGHT, paws: LIGHT })
    k.spot(head, front(0, -0.55), 0.78, 0.44, LIGHT, 1)
    for (const side of SIDES) {
      k.spot(head, front(side * 0.4, 0.1), 0.24, 0.24, LIGHT, 1, side * 0.4)
      // Fluffy cheeks and chest
      for (const [y, out] of [[0.96, 0.15], [0.83, 0.17], [0.72, 0.12]] as const) {
        k.limb(y > 0.9 ? FUR : LIGHT, [[side * 0.38, y + 0.05, 0.14], [side * (0.47 + out * 0.3), y - 0.02, 0.12], [side * (0.49 + out * 0.65), y - 0.1, 0.1]], [0.12, 0.085, 0.01], { steps: 4, flatten: 0.8 })
      }
    }
    for (const [x, y] of [[-0.12, 0.5], [0, 0.42], [0.12, 0.5]] as const) k.limb(LIGHT, [[x, y + 0.14, 0.2], [x * 0.9, y, 0.31], [x * 0.7, y - 0.1, 0.3]], [0.1, 0.07, 0.01], { steps: 4 })
    for (const x of [-0.07, 0.05]) k.limb(FUR, [[x * 0.5, 1.4, 0.26], [x, 1.52, 0.27]], [0.06, 0.008], { steps: 3, sides: 6 })
    eyes(k, head, { iris: 0xe0962c, y: -0.02, size: 1.02 })
    blush(k, head)
    dogMuzzle(k, LIGHT)
    pointedEars(k, FUR, 0xe9d9d6, 1.05)
    const tail: Vec[] = [[0, 0.56, -0.5], [0.16, 0.58, -0.7], [0.34, 0.78, -0.82], [0.38, 1.1, -0.74]]
    k.limb(FUR, tail, [0.08, 0.17, 0.19, 0.02], { steps: 12 })
    k.limb(LIGHT, tail, [0.085, 0.175, 0.2, 0.025], { part: [0.66, 1], steps: 6 })
  },

  white_tiger(k) {
    const FUR = 0xf6f6f4
    const DARK = 0x3f4452
    const { head, trunk } = standing(k, { fur: FUR, belly: WHITE, paws: WHITE })
    stripes(k, head, trunk, DARK, 0.085)
    for (const side of SIDES) {
      k.stripe(head, [front(side * 0.3, 0.3), front(side * 0.46, 0.34), front(side * 0.6, 0.26)], 0.07, DARK, 2)
      for (const z of [0.1, -0.4]) for (const y of [0.22, 0.34]) {
        k.limb(DARK, [[side * 0.262, y + 0.015, z + 0.05], [side * 0.266, y, z - 0.05]], [0.02, 0.012], { steps: 2, sides: 5 }).userData.noInk = true
      }
    }
    eyes(k, head, { iris: 0x3f9be0 })
    k.oval(WHITE, [0, 0.87, 0.57], [0.17, 0.1, 0.08], 14).userData.noInk = true
    const muzzle = new Blob([0, 0.87, 0.57], [0.17, 0.1, 0.08])
    k.spot(muzzle, front(0, 0.62), 0.34, 0.26, 0xf08f96, 2)
    for (const side of SIDES) k.stripe(muzzle, [front(0, 0.3), front(side * 0.15, -0.2), front(side * 0.55, 0)], 0.12, INK, 2)
    blush(k, head, 0xf9c3bd)
    roundEars(k, FUR, 0xf3c5c2, 0.165, DARK)
    k.limb(FUR, TAIL, [0.08, 0.075, 0.08, 0.08])
    for (const part of [[0.22, 0.32], [0.42, 0.52], [0.62, 0.72]] as const) k.limb(DARK, TAIL, [0.088, 0.083, 0.088, 0.088], { part, steps: 2 })
    k.limb(DARK, TAIL, [0.09, 0.086, 0.09, 0.09], { part: [0.84, 1], steps: 3 })
    k.oval(DARK, [0.36, 1.1, -0.7], [0.09, 0.09, 0.09], 10)
  },

  star_cat(k) {
    const FUR = 0xae8be0
    const STAR = 0xffe08a
    const { head, trunk } = standing(k, { fur: FUR, belly: 0xc0a2ea, paws: 0xc0a2ea })
    eyes(k, head, { iris: 0xf0a92e })
    blush(k, head, 0xe594cf)
    smile(k, head, 0xf08aa8)
    whiskers(k, 0xe6b6e6, 0.86, 0.46)
    pointedEars(k, FUR, 0xeaa0b8)
    const sparkle = (blob: Blob, where: Vec, size: number) => k.twinkle(blob, where, size, STAR)
    sparkle(head, front(0, 0.55), 0.2)
    for (const [x, y] of [[-0.35, 0.5], [0.34, 0.55], [-0.2, 0.75], [0.2, 0.32], [0.6, 0.3], [-0.62, 0.28]] as const) k.spot(head, front(x, y), 0.025, 0.025, STAR, 2)
    for (const side of SIDES) {
      sparkle(trunk, mirror(side, [1, 0.35, -0.05]), 0.3)
      sparkle(trunk, mirror(side, [0.9, 0.5, -0.75]), 0.2)
      for (const [y, z] of [[0.75, -0.35], [-0.05, 0.3], [0, -0.5]] as const) k.spot(trunk, mirror(side, [0.9, y, z]), 0.05, 0.05, STAR, 2)
    }
    k.limb(FUR, TAIL, [0.08, 0.07, 0.065, 0.06])
    k.glow(k.star(0xf7c64e, 0.2, [0.38, 1.26, -0.68]))
  },

  emerald_dragon(k) {
    const FUR = 0x68c873
    const DARK = 0x3f9a55
    const BELLY = 0xf6e6a6
    const trunk = new Blob([0, 0.46, -0.04], [0.34, 0.4, 0.33], 0.16)
    const head = new Blob([0, 1.04, 0.12], [0.45, 0.4, 0.4], 0.06)
    k.body(trunk, FUR)
    k.spot(trunk, front(0, -0.05), 0.48, 0.75, BELLY, 1)
    for (const y of [-0.55, -0.28, 0, 0.28]) k.stripe(trunk, [front(-0.4, y + 0.03), front(0, y - 0.04), front(0.4, y + 0.03)], 0.035, 0xd9bd6c, 2)
    k.body(head, FUR, 26)
    const snout = new Blob([0, 0.9, 0.42], [0.25, 0.14, 0.17])
    k.body(snout, 0x74cb7c, 16).userData.noInk = true
    for (const side of SIDES) {
      k.spot(snout, front(side * 0.3, 0.55), 0.07, 0.07, DARK, 2)
      k.stripe(snout, [front(0, -0.25), front(side * 0.35, -0.3), front(side * 0.7, -0.02)], 0.09, INK, 2)
    }
    eyes(k, head, { iris: 0x2f8a4c, x: 0.46, y: 0.08, size: 1.1 })
    blush(k, head, 0xf2b28c, 0.74, -0.2)
    for (const [x, y] of [[-0.3, 0.62], [0.34, 0.58], [0.15, 0.78]] as const) k.spot(head, front(x, y), 0.06, 0.05, 0x86d88c, 1)
    for (const side of SIDES) {
      // Horns with rings
      const horn: Vec[] = [[side * 0.22, 1.36, 0.06], [side * 0.32, 1.52, 0.02], [side * 0.36, 1.7, 0.04]]
      k.limb(GOLD, horn, [0.095, 0.075, 0.015], { steps: 6 })
      for (const part of [[0.22, 0.28], [0.46, 0.52]] as const) k.limb(0xd19a30, horn, [0.1, 0.08, 0.02], { part, steps: 1 })
      // Frill ears
      for (const [color, size, z] of [[FUR, 1, 0], [0xf0cf8a, 0.7, 0.025]] as const) {
        const ear = k.plate(color, [[0, -0.12], [0.2, -0.14], [0.2, 0], [0.31, 0.06], [0.24, 0.15], [0.3, 0.28], [0, 0.14]].map(([x, y]) => [side * x! * size, y! * size] as const))
        ear.position.set(side * 0.42, 1.04, 0.02 + z)
        ear.rotation.y = -side * 0.35
        if (z) ear.userData.noInk = true
      }
      // Wings
      for (const [color, size, z] of [[DARK, 1.35, 0], [0xf0d795, 1.12, 0.025]] as const) {
        const wing = k.plate(color, [[0, 0], [0.16, 0.2], [0.5, 0.36], [0.6, 0.1], [0.48, 0.02], [0.44, -0.14], [0.3, -0.08], [0.2, -0.2], [0.08, -0.1]].map(([x, y]) => [side * x! * size, y! * size] as const))
        wing.position.set(side * 0.2, 0.76, -0.26 + z)
        wing.rotation.y = side * 0.3
        if (z) wing.userData.noInk = true
      }
      k.limb(FUR, [[side * 0.28, 0.66, 0.14], [side * 0.27, 0.52, 0.28], [side * 0.18, 0.47, 0.36]], [0.09, 0.08, 0.065], { steps: 5 })
      k.oval(FUR, [side * 0.28, 0.2, 0.06], [0.17, 0.2, 0.22], 14)
      k.oval(FUR, [side * 0.24, 0.07, 0.24], [0.13, 0.075, 0.17], 12)
      for (const dx of [-0.07, 0, 0.07]) k.oval(GOLD, [side * 0.24 + dx, 0.045, 0.4], [0.03, 0.03, 0.04], 6).userData.noInk = true
    }
    k.limb(FUR, [[0, 0.22, -0.2], [0.08, 0.15, -0.5], [0.34, 0.12, -0.68], [0.62, 0.24, -0.64]], [0.2, 0.16, 0.1, 0.015], { steps: 12 })
    // Spikes from the head down the back
    const spikes: readonly (readonly [Vec, number])[] = [
      [[0, 1.42, 0.22], 0.15], [[0, 1.42, 0], 0.13], [[0, 1.28, -0.2], 0.12], [[0, 1.05, -0.28], 0.11],
      [[0, 0.72, -0.27], 0.1], [[0, 0.5, -0.36], 0.1], [[0.05, 0.28, -0.46], 0.09], [[0.2, 0.22, -0.61], 0.08],
    ]
    for (const [[x, y, z], size] of spikes) {
      const back = Math.max(0, 1.3 - y) * 0.16
      k.limb(GOLD, [[x, y - 0.03, z], [x, y + size, z - back]], [0.055, 0.008], { steps: 2, sides: 7 })
    }
  },

  baby_phoenix(k) {
    const RED = 0xf2703a
    const ORANGE = 0xff9a42
    const YELLOW = 0xffcf5e
    const trunk = new Blob([0, 0.5, -0.04], [0.33, 0.34, 0.34], 0.06)
    const head = new Blob([0, 1, 0.08], [0.41, 0.38, 0.37], 0.06)
    for (const side of SIDES) {
      k.limb(GOLD, [[side * 0.14, 0.25, 0], [side * 0.14, 0.06, 0.02]], [0.045, 0.04], { steps: 2, sides: 7 })
      for (const turn of [-0.5, 0, 0.5]) k.limb(GOLD, [[side * 0.14, 0.045, 0.02], [side * 0.14 + Math.sin(turn) * 0.15, 0.035, 0.02 + Math.cos(turn) * 0.16]], [0.04, 0.02], { steps: 2, sides: 6 })
    }
    k.body(trunk, RED)
    k.spot(trunk, front(0, 0.3), 0.42, 0.5, 0xffe39a, 1)
    for (const [x, y] of [[-0.2, -0.3], [0.2, -0.3], [0, -0.45]] as const) k.spot(trunk, front(x, y), 0.14, 0.1, ORANGE, 2)
    k.body(head, ORANGE, 26)
    k.spot(head, front(0, -0.12), 0.72, 0.55, 0xffdc86, 1)
    eyes(k, head, { iris: 0x8a3a1c, x: 0.42, y: 0 })
    blush(k, head, 0xf99a6c, 0.7, -0.3)
    // Beak that bends down
    k.limb(0xeeb03a, [[0, 0.95, 0.4], [0, 0.94, 0.52], [0, 0.86, 0.58]], [0.095, 0.06, 0.012], { steps: 6 })
    const flame = (color: number, through: readonly Vec[], r: number, inner?: number) => {
      k.limb(color, through, [r * 0.6, r, r * 0.6, 0.008], { steps: 10, flatten: 0.6 })
      if (inner === undefined) return
      k.glow(k.limb(inner, through.map(([x, y, z]): Vec => [x, y, z + 0.035]), [r * 0.2, r * 0.62, r * 0.25, 0.004], { steps: 8, flatten: 0.6 })).userData.noInk = true
    }
    // Crest
    flame(RED, [[0, 1.28, 0.02], [-0.02, 1.48, -0.04], [0.06, 1.66, -0.04], [0.02, 1.84, 0]], 0.15, YELLOW)
    flame(ORANGE, [[0.12, 1.28, 0.06], [0.2, 1.42, 0.04], [0.3, 1.52, 0.02]], 0.11)
    flame(ORANGE, [[-0.12, 1.28, 0.06], [-0.2, 1.4, 0.04], [-0.26, 1.54, 0.02]], 0.11)
    flame(YELLOW, [[0.02, 1.26, 0.2], [0.07, 1.38, 0.22], [0.03, 1.5, 0.2]], 0.075)
    for (const side of SIDES) {
      // Feathers at the cheeks
      for (const y of [0.9, 1.04]) k.limb(RED, [[side * 0.34, y, 0], [side * 0.45, y - 0.04, -0.04], [side * 0.52, y - 0.12, -0.06]], [0.1, 0.07, 0.01], { steps: 4 })
      // Folded wings in three layers
      ;[[RED, 0.62, 0.56], [ORANGE, 0.58, 0.42], [YELLOW, 0.54, 0.3]].forEach(([color, y, length], i) => {
        k.limb(color!, [[side * (0.3 + i * 0.05), y!, 0.06], [side * (0.4 + i * 0.045), y! - length! * 0.45, -0.08], [side * (0.36 + i * 0.04), y! - length! * 0.65, -0.1 - length! * 0.5]], [0.13 - i * 0.02, 0.12 - i * 0.02, 0.015], { steps: 6, flatten: 1 })
      })
    }
    // Tail of flames
    flame(RED, [[0, 0.4, -0.28], [-0.12, 0.42, -0.5], [-0.2, 0.62, -0.72], [-0.14, 0.86, -0.8]], 0.12)
    flame(RED, [[0.02, 0.4, -0.28], [0.18, 0.4, -0.5], [0.3, 0.56, -0.7], [0.28, 0.8, -0.8]], 0.12)
    flame(ORANGE, [[0, 0.42, -0.28], [0.02, 0.48, -0.56], [0.06, 0.76, -0.78], [0.02, 1.06, -0.82]], 0.14, YELLOW)
  },
}

export const ANIMAL_MODEL_IDS = Object.keys(ANIMALS)

export function createAnimal(animalId: string): THREE.Mesh {
  const kit = new AnimalKit()
  ANIMALS[animalId]!(kit)
  return bakeDetailed(kit.group, 0.015)
}
