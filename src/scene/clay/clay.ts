import * as THREE from 'three'

/** Clay made of distance fields: parts melt into each other instead of overlapping. */
export type V3 = readonly [number, number, number]
export type Field = (x: number, y: number, z: number) => number

/** Math.hypot is many times slower */
const len = (x: number, y: number, z = 0) => Math.sqrt(x * x + y * y + z * z)
const clamp01 = (v: number) => Math.min(1, Math.max(0, v))

export function ellipsoid(c: V3, r: V3, rot: V3 = [0, 0, 0]): Field {
  const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot)).invert().elements
  const turned = rot.some(v => v !== 0)
  return (px, py, pz) => {
    let x = px - c[0], y = py - c[1], z = pz - c[2]
    if (turned) [x, y, z] = [m[0]! * x + m[4]! * y + m[8]! * z, m[1]! * x + m[5]! * y + m[9]! * z, m[2]! * x + m[6]! * y + m[10]! * z]
    const k0 = len(x / r[0], y / r[1], z / r[2])
    const k1 = len(x / r[0] ** 2, y / r[1] ** 2, z / r[2] ** 2)
    return k1 < 1e-6 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1
  }
}

/** Rod with a different radius at each end. `flat` squeezes it along z. */
export function cone(a: V3, b: V3, r1: number, r2: number, flat = 1): Field {
  const az = a[2]
  const bx = b[0] - a[0], by = b[1] - a[1], bz = (b[2] - az) / flat
  const l2 = bx * bx + by * by + bz * bz
  return (px, py, pz) => {
    const x = px - a[0], y = py - a[1], z = (pz - az) / flat
    const t = clamp01((x * bx + y * by + z * bz) / l2)
    return (len(x - bx * t, y - by * t, z - bz * t) - (r1 + (r2 - r1) * t)) * Math.min(1, flat * 1.4)
  }
}

/** Takes `hollow` out of one part only */
export function carve(field: Field, hollow: Field, k = 0.03): Field {
  return (x, y, z) => {
    const d = field(x, y, z), e = -hollow(x, y, z)
    const h = Math.max(k - Math.abs(d - e), 0) / k
    return Math.max(d, e) + h * h * k * 0.25
  }
}

/** Smooth tube through the points */
export function tube(points: readonly V3[], radii: readonly number[], flat = 1): Field {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)))
  const n = (points.length - 1) * 4
  const rods: Field[] = []
  const radius = (t: number) => {
    const f = t * (points.length - 1), i = Math.min(points.length - 2, Math.floor(f))
    return radii[i]! + (radii[i + 1]! - radii[i]!) * (f - i)
  }
  const at = (t: number) => curve.getPoint(t).toArray() as V3
  for (let i = 0; i < n; i++) rods.push(cone(at(i / n), at((i + 1) / n), radius(i / n), radius((i + 1) / n), flat))
  return (x, y, z) => {
    let d = 1e3
    for (const rod of rods) d = Math.min(d, rod(x, y, z))
    return d
  }
}

interface Part { field: Field; color: THREE.Color; k: number }
/** Covers the parts numbered from..to, so that a bell added later keeps its own colour */
interface Paint { field: Field; color: THREE.Color; soft: number; amount: number; from: number; to: number }
export interface Eye { x: number; y: number; size: number; iris?: number }

/** Largest `k` in use */
const WIDEST_BLEND = 0.3

export class Clay {
  readonly parts: Part[] = []
  readonly paints: Paint[] = []
  readonly eyes: Eye[] = []
  nose?: { y: number; color: number; size: number }
  smile?: { y: number; width: number }

  add(color: number, field: Field, k = 0.08): void { this.parts.push({ field, color: new THREE.Color(color), k }) }
  paint(color: number, field: Field, soft = 0.01, amount = 1, from = 0): void { this.paints.push({ field, color: new THREE.Color(color), soft, amount, from, to: this.parts.length }) }
  /** Calls `draw` for the right side (1) and the left side (-1) */
  both(draw: (s: 1 | -1) => void): void { draw(1); draw(-1) }
  chain(color: number, points: readonly V3[], radii: readonly number[], k = 0.06, flat = 1): void {
    this.add(color, tube(points, radii, flat), k)
  }

  distance: Field = (x, y, z) => {
    let d = 1e3
    for (const { field, k } of this.parts) {
      const e = field(x, y, z)
      const h = Math.max(k - Math.abs(d - e), 0) / k
      d = Math.min(d, e) - h * h * k * 0.25
    }
    return Math.max(d, -y)
  }

  /** Only the parts that matter within `reach` of a point, which is much quicker to ask */
  nearby(x: number, y: number, z: number, reach: number): Field {
    const away = this.parts.map(p => p.field(x, y, z))
    const limit = Math.min(...away) + reach * 2.6 + WIDEST_BLEND
    const few = new Clay()
    few.parts.push(...this.parts.filter((_, i) => away[i]! < limit))
    return few.distance
  }

  color(x: number, y: number, z: number, out: THREE.Color): THREE.Color {
    const near = this.parts.map(p => p.field(x, y, z))
    const min = Math.min(...near)
    let total = 0
    out.setRGB(0, 0, 0)
    const weights = near.map(d => Math.exp((min - d) / 0.012))
    weights.forEach((w, i) => {
      total += w
      const c = this.parts[i]!.color
      out.r += c.r * w; out.g += c.g * w; out.b += c.b * w
    })
    out.multiplyScalar(1 / total)
    for (const p of this.paints) {
      let t = clamp01(0.5 - p.field(x, y, z) / (2 * p.soft))
      let share = 0
      for (let i = p.from; i < p.to; i++) share += weights[i]!
      t *= p.amount * (share / total)
      if (t > 0) out.lerp(p.color, t * t * (3 - 2 * t))
    }
    return out
  }

  normal(x: number, y: number, z: number, d: Field = this.distance, e = 0.01): THREE.Vector3 {
    const [a, b, c, f] = [d(x + e, y - e, z - e), d(x - e, y - e, z + e), d(x - e, y + e, z - e), d(x + e, y + e, z + e)]
    return new THREE.Vector3(a - b - c + f, -a - b + c + f, -a + b - c + f).normalize()
  }

  /** The point of the surface seen from the front */
  front(x: number, y: number): THREE.Vector3 {
    let z = 1.6
    for (let i = 0; i < 90; i++) {
      const d = this.distance(x, y, z)
      if (d < 0.001) break
      z -= d * 0.8
    }
    return new THREE.Vector3(x, y, z)
  }
}

/** Room that every animal fits into */
export const BOUNDS = { x: 1.15, y: 2.3, back: 1.2, front: 1.05 }
