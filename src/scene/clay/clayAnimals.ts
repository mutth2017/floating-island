import { Clay, carve, cone, ellipsoid, type V3 } from './clay'

const CREAM = 0xfff4e2
const PINK = 0xf79aa4
const BLUSH = 0xff8f94

function blush(k: Clay, x = 0.4, y = 0.98, z = 0.52, color = BLUSH): void {
  k.both(s => k.paint(color, ellipsoid([s * x, y, z], [0.1, 0.065, 0.2]), 0.05, 0.6))
}

interface Pet { fur: number; light?: number; paws?: number; cheeks?: number }

/** Head, body and four short legs of the cats and dogs */
function pet(k: Clay, { fur, light, paws = light ?? fur, cheeks = 0.25 }: Pet): void {
  k.add(fur, ellipsoid([0, 0.5, -0.16], [0.33, 0.3, 0.47]))
  k.add(fur, ellipsoid([0, 0.62, 0.12], [0.3, 0.3, 0.28]), 0.15)
  k.add(fur, ellipsoid([0, 1.18, 0.16], [0.57, 0.5, 0.49]), 0.1)
  k.both(s => {
    k.add(fur, ellipsoid([s * 0.26, 1.0, 0.34], [cheeks, 0.22, 0.24]), 0.16)
    k.add(fur, cone([s * 0.19, 0.42, 0.14], [s * 0.2, 0.1, 0.18], 0.145, 0.125), 0.09)
    k.add(fur, cone([s * 0.2, 0.42, -0.42], [s * 0.21, 0.1, -0.44], 0.19, 0.125), 0.1)
    k.add(fur, ellipsoid([s * 0.2, 0.07, 0.25], [0.14, 0.1, 0.17]), 0.06)
    k.add(fur, ellipsoid([s * 0.21, 0.07, -0.38], [0.14, 0.1, 0.17]), 0.06)
    if (paws !== fur) {
      k.paint(paws, ellipsoid([s * 0.2, 0.02, 0.22], [0.24, 0.17, 0.26]))
      k.paint(paws, ellipsoid([s * 0.21, 0.02, -0.4], [0.24, 0.17, 0.26]))
    }
  })
  if (light !== undefined) k.paint(light, ellipsoid([0, 0.55, 0.42], [0.2, 0.3, 0.22]))
}

/** Pointed ears with a hollow */
function ears(k: Clay, fur: number, inside: number, { x = 0.33, tip = [0.45, 1.93, 0.08] as V3, r = 0.2 } = {}): void {
  k.both(s => {
    const base: V3 = [s * x, 1.5, 0.12]
    const end: V3 = [s * tip[0], tip[1], tip[2]]
    const inner = (grow: number) => cone([base[0] * 1.03, base[1] + 0.05, 0.29], [end[0] * 0.98, end[1] - 0.11, 0.2], r * 0.6 + grow, 0.025 + grow, 0.8)
    const from = k.parts.length
    k.add(fur, carve(cone(base, end, r, 0.05, 0.65), inner(0)), 0.05)
    k.paint(inside, inner(0.012), 0.01, 1, from)
  })
}

function roundEars(k: Clay, fur: number, inside: number, x: number, y: number, r: number): void {
  k.both(s => {
    const from = k.parts.length
    k.add(fur, carve(ellipsoid([s * x, y, 0.06], [r, r, r * 0.6]), ellipsoid([s * x, y, 0.06 + r * 0.75], [r * 0.62, r * 0.62, r * 0.45])), 0.05)
    k.paint(inside, ellipsoid([s * x, y, 0.06 + r * 0.72], [r * 0.68, r * 0.68, r * 0.56]), 0.01, 1, from)
  })
}

function muzzle(k: Clay, color: number, size = 1): void {
  k.add(color, ellipsoid([0, 1.0, 0.6], [0.2 * size, 0.13 * size, 0.15 * size]), 0.09)
}

/** Stripes on forehead, cheeks, back and legs */
function stripes(k: Clay, color: number, legs: boolean): void {
  for (const x of [-0.15, 0, 0.15]) k.paint(color, cone([x * 0.9, x ? 1.5 : 1.46, 0.6], [x * 1.1, 1.72, 0.2], 0.018, 0.034))
  k.both(s => {
    for (const y of [1.02, 1.17]) k.paint(color, cone([s * 0.5, y, 0.4], [s * 0.66, y + 0.03, 0.02], 0.014, 0.032))
    if (legs) for (const z of [0.16, -0.44]) for (const y of [0.2, 0.31]) k.paint(color, ellipsoid([s * 0.36, y, z], [0.12, 0.024, 0.14]))
  })
  for (const z of [-0.06, -0.24, -0.42]) k.paint(color, ellipsoid([0, 0.78, z], [0.5, 0.3, 0.036]))
}

const TAIL: readonly V3[] = [[0.02, 0.6, -0.56], [0.14, 0.68, -0.78], [0.34, 0.92, -0.84], [0.42, 1.22, -0.76]]
function tail(k: Clay, color: number, radii = [0.1, 0.1, 0.1, 0.09], points = TAIL): void {
  k.chain(color, points, radii)
}
const along = (points: readonly V3[], t: number): V3 => {
  const i = Math.min(points.length - 2, Math.floor(t * (points.length - 1)))
  const f = t * (points.length - 1) - i
  return [0, 1, 2].map(n => points[i]![n]! + (points[i + 1]![n]! - points[i]![n]!) * f) as unknown as V3
}

/** The animals that Mut liked best in this style (D-47) */
export const CLAY_ANIMALS: Record<string, (k: Clay) => void> = {
  fat_hamster(k) {
    const FUR = 0xf9bd74
    k.add(FUR, ellipsoid([0, 0.52, 0], [0.6, 0.53, 0.52]))
    k.paint(CREAM, ellipsoid([0, 0.42, 0.5], [0.38, 0.36, 0.3]))
    k.add(FUR, ellipsoid([0, 1.1, 0.06], [0.54, 0.46, 0.46]), 0.3)
    roundEars(k, FUR, PINK, 0.41, 1.55, 0.17)
    k.both(s => {
      k.add(FUR, ellipsoid([s * 0.3, 0.98, 0.28], [0.29, 0.25, 0.25]), 0.15)
      k.paint(CREAM, ellipsoid([s * 0.24, 0.92, 0.5], [0.25, 0.16, 0.2]))
      k.add(FUR, cone([s * 0.5, 0.68, 0.16], [s * 0.15, 0.57, 0.52], 0.13, 0.085), 0.05)
      k.paint(PINK, ellipsoid([s * 0.11, 0.57, 0.6], [0.09, 0.1, 0.12]))
      k.add(PINK, ellipsoid([s * 0.28, 0.07, 0.42], [0.15, 0.09, 0.2]), 0.02)
    })
    k.paint(0xdb9148, cone([0, 1.62, 0.1], [0, 1.4, 0.5], 0.06, 0.02))
    k.add(0x7d5638, ellipsoid([0, 0.55, 0.64], [0.1, 0.15, 0.08]), 0.01)
    for (const x of [-0.045, 0.045]) k.paint(0xe9d3b0, cone([x, 0.45, 0.73], [x * 0.6, 0.67, 0.7], 0.012, 0.01))
    k.add(FUR, ellipsoid([0, 0.3, -0.55], [0.08, 0.08, 0.08]), 0.04)
    blush(k, 0.4, 0.98, 0.46)
    k.eyes.push({ x: 0.23, y: 1.17, size: 0.92 }, { x: -0.23, y: 1.17, size: 0.92 })
    k.nose = { y: 1.06, color: 0xf07f86, size: 0.7 }
    k.smile = { y: 1.02, width: 0.08 }
  },
  grey_wolf(k) {
    const [FUR, WHITE] = [0x9ea5b2, 0xf7f5f0]
    pet(k, { fur: FUR, light: WHITE })
    ears(k, FUR, 0xf3d9d2, { x: 0.33, tip: [0.42, 2.0, 0.08], r: 0.2 })
    k.both(s => {
      // Cheek fur in three soft points
      for (const [y, l] of [[1.06, 0.2], [0.94, 0.22], [0.84, 0.16]] as const) {
        k.add(WHITE, cone([s * 0.42, y + 0.04, 0.14], [s * (0.52 + l), y - 0.1, 0.06], 0.12, 0.04, 0.9), 0.035)
      }
      k.paint(WHITE, ellipsoid([s * 0.25, 1.2, 0.6], [0.19, 0.2, 0.26]))
      k.paint(WHITE, ellipsoid([s * 0.3, 0.92, 0.46], [0.3, 0.17, 0.3]))
    })
    for (const [x, y, dx] of [[0, 0.72, 0], [0.13, 0.76, 0.06], [-0.13, 0.76, -0.06]] as const) k.add(WHITE, cone([x, y, 0.32], [x + dx, y - 0.24, 0.42], 0.12, 0.035), 0.05)
    k.both(s => k.add(FUR, cone([s * 0.07, 1.62, 0.2], [s * 0.11, 1.82, 0.26], 0.07, 0.015), 0.05))
    muzzle(k, WHITE, 1.15)
    const t: V3[] = [[0, 0.6, -0.54], [0.12, 0.6, -0.78], [0.32, 0.8, -0.94], [0.44, 1.12, -0.9]]
    k.chain(FUR, t, [0.1, 0.17, 0.2, 0.04], 0.08)
    k.paint(WHITE, ellipsoid([0.43, 1.13, -0.9], [0.26, 0.22, 0.26]))
    blush(k, 0.42, 1.0)
    k.eyes.push({ x: 0.25, y: 1.21, size: 0.98, iris: 0xf2a62c }, { x: -0.25, y: 1.21, size: 0.98, iris: 0xf2a62c })
    k.nose = { y: 1.08, color: 0x24190f, size: 1.15 }
    k.smile = { y: 1.0, width: 0.1 }
  },
  white_tiger(k) {
    const [FUR, DARK] = [0xfbfaf6, 0x3a404d]
    pet(k, { fur: FUR, cheeks: 0.29 })
    roundEars(k, DARK, PINK, 0.41, 1.6, 0.19)
    stripes(k, DARK, true)
    tail(k, FUR, [0.1, 0.11, 0.11, 0.11])
    for (const t of [0.2, 0.42, 0.62]) k.paint(DARK, ellipsoid(along(TAIL, t), [0.2, 0.05, 0.2], [0.9 - t, 0, 0]))
    k.paint(DARK, ellipsoid([0.42, 1.29, -0.75], [0.2, 0.14, 0.2]))
    muzzle(k, 0xffffff, 1.15)
    blush(k, 0.42, 1.0)
    k.eyes.push({ x: 0.25, y: 1.2, size: 1, iris: 0x46a8e8 }, { x: -0.25, y: 1.2, size: 1, iris: 0x46a8e8 })
    k.nose = { y: 1.09, color: 0xf2838c, size: 1 }
    k.smile = { y: 1.01, width: 0.11 }
  },
}
