import * as THREE from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { Kit } from './kit'

export type Vec = readonly [number, number, number]

/** Direction on a round shape seen from the front: x to the right, y up, both within the unit circle */
export const front = (x: number, y: number): Vec => [x, y, Math.sqrt(Math.max(0, 1 - x * x - y * y))]

/**
 * A round body part. Markings are laid on the very same surface, so stripes and eyes stay sharp
 * at any size. `heavy` makes it wider at the bottom, `tilt` tips it forward.
 */
export class Blob {
  constructor(
    readonly centre: Vec,
    private readonly radius: Vec,
    private readonly heavy = 0,
    private readonly tilt = 0,
  ) {}

  at(direction: THREE.Vector3, lift = 0): THREE.Vector3 {
    const d = direction.clone().normalize()
    const wide = 1 - this.heavy * d.y
    const [rx, ry, rz] = this.radius
    return new THREE.Vector3(d.x * (rx * wide + lift), d.y * (ry + lift), d.z * (rz * wide + lift))
      .applyAxisAngle(new THREE.Vector3(1, 0, 0), this.tilt)
      .add(new THREE.Vector3(...this.centre))
  }
}

/** Parts for the animals. The front is +z and the feet stand on y = 0. */
export class AnimalKit extends Kit {
  private flat(mesh: THREE.Mesh): THREE.Mesh {
    Object.assign(mesh.userData, { flat: true, noInk: true })
    return mesh
  }

  glow(mesh: THREE.Mesh): THREE.Mesh {
    mesh.userData.glow = true
    return mesh
  }

  body(blob: Blob, color: number, sides = 22): THREE.Mesh {
    const sphere = new THREE.SphereGeometry(1, sides, Math.round(sides * 0.64))
    sphere.deleteAttribute('uv')
    sphere.deleteAttribute('normal')
    const p = sphere.getAttribute('position')
    for (let i = 0; i < p.count; i++) {
      const v = blob.at(new THREE.Vector3().fromBufferAttribute(p, i))
      p.setXYZ(i, v.x, v.y, v.z)
    }
    const geometry = mergeVertices(sphere)
    geometry.computeVertexNormals()
    return this.add(geometry, color, 0, 0, 0)
  }

  oval(color: number, centre: Vec, radius: Vec, sides = 12): THREE.Mesh {
    return this.body(new Blob(centre, radius), color, sides)
  }

  // ---- Markings ----

  /** Rows of points that lie on a blob, facing outwards */
  private sheet(rows: THREE.Vector3[][], centre: Vec, color: number): THREE.Mesh {
    const c = new THREE.Vector3(...centre)
    const points: number[] = []
    const triangle = (a: THREE.Vector3, b: THREE.Vector3, d: THREE.Vector3) => {
      const normal = b.clone().sub(a).cross(d.clone().sub(a))
      if (normal.lengthSq() < 1e-14) return
      const outward = a.clone().add(b).add(d).divideScalar(3).sub(c)
      for (const v of normal.dot(outward) > 0 ? [a, b, d] : [a, d, b]) points.push(v.x, v.y, v.z)
    }
    for (let i = 0; i + 1 < rows.length; i++) {
      const [upper, lower] = [rows[i]!, rows[i + 1]!]
      for (let j = 0; j + 1 < upper.length; j++) {
        triangle(upper[j]!, lower[j]!, lower[j + 1]!)
        triangle(upper[j]!, lower[j + 1]!, upper[j + 1]!)
      }
    }
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
    geometry.computeVertexNormals()
    return this.flat(this.add(geometry, color, 0, 0, 0))
  }

  /** Oval patch around a direction. `layer` decides which of two patches lies on top. */
  spot(blob: Blob, where: Vec, w: number, h: number, color: number, layer = 1, turn = 0): THREE.Mesh {
    const c = new THREE.Vector3(...where).normalize()
    const up = Math.abs(c.y) > 0.95 ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(0, 1, 0)
    const right = up.clone().cross(c).normalize()
    const top = c.clone().cross(right)
    const rings = Math.ceil(Math.max(w, h) / 0.14) + 1
    const around = Math.max(w, h) > 0.06 ? 18 : 8
    const rows = Array.from({ length: rings + 1 }, (_, i) => Array.from({ length: around + 1 }, (_, j) => {
      const a = (j / around) * Math.PI * 2
      const [x, y] = [(Math.cos(a) * w * i) / rings, (Math.sin(a) * h * i) / rings]
      const d = c.clone()
        .addScaledVector(right, x * Math.cos(turn) - y * Math.sin(turn))
        .addScaledVector(top, x * Math.sin(turn) + y * Math.cos(turn))
      return blob.at(d, 0.004 + layer * 0.006)
    }))
    return this.sheet(rows, blob.centre, color)
  }

  /** Four-pointed star that lies on the surface */
  twinkle(blob: Blob, where: Vec, size: number, color: number, layer = 2): void {
    const c = new THREE.Vector3(...where).normalize()
    const right = new THREE.Vector3(0, 1, 0).cross(c).normalize()
    const top = c.clone().cross(right)
    const at = (x: number, y: number) => blob.at(c.clone().addScaledVector(right, x * size).addScaledVector(top, y * size), 0.004 + layer * 0.006)
    const rows = Array.from({ length: 4 }, (_, ring) => Array.from({ length: 9 }, (_, i) => {
      const a = (i * Math.PI) / 4
      const r = ((i % 2 ? 0.28 : 1) * ring) / 3
      return at(Math.sin(a) * r * 0.75, Math.cos(a) * r)
    }))
    this.sheet(rows, blob.centre, color)
  }

  /** Stripe through some directions, thin at both ends */
  stripe(blob: Blob, through: readonly Vec[], width: number, color: number, layer = 1): THREE.Mesh {
    const curve = new THREE.CatmullRomCurve3(through.map(v => new THREE.Vector3(...v).normalize()))
    const n = 10
    const rows = Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n
      const d = curve.getPoint(t).normalize()
      const side = d.clone().cross(curve.getTangent(t)).normalize()
      const half = (width / 2) * Math.pow(Math.sin(Math.PI * Math.min(0.97, Math.max(0.03, t))), 0.6)
      return [-1, 0, 1].map(s => blob.at(d.clone().addScaledVector(side, s * half), 0.004 + layer * 0.006))
    })
    return this.sheet(rows, blob.centre, color)
  }

  // ---- Limbs, tails, feathers ----

  /** Round limb along a curve. Radii are spread evenly over it; `part` draws only a stretch of it. */
  limb(color: number, through: readonly Vec[], radii: readonly number[], options: { part?: readonly [number, number]; sides?: number; steps?: number; flatten?: number } = {}): THREE.Mesh {
    const { part = [0, 1], sides = 10, steps = 10, flatten = 1 } = options
    const curve = new THREE.CatmullRomCurve3(through.map(v => new THREE.Vector3(...v)))
    const radiusAt = (t: number) => {
      const at = t * (radii.length - 1)
      const i = Math.min(radii.length - 2, Math.floor(at))
      return radii[i]! + (radii[i + 1]! - radii[i]!) * (at - i)
    }
    const rings: { centre: THREE.Vector3; r: number; t: number }[] = []
    const cap = (t: number, sign: number) => [0.15, 0.6, 0.9].map(s => {
      const r = radiusAt(t)
      return { centre: curve.getPoint(t).addScaledVector(curve.getTangent(t), sign * r * Math.sqrt(1 - s * s)), r: r * s, t }
    })
    const whole = part[0] === 0 && part[1] === 1
    if (whole) rings.push(...cap(0, -1))
    for (let i = 0; i <= steps; i++) {
      const t = part[0] + ((part[1] - part[0]) * i) / steps
      rings.push({ centre: curve.getPoint(t), r: radiusAt(t), t })
    }
    if (whole) rings.push(...cap(1, 1).reverse())
    let side = new THREE.Vector3(1, 0, 0)
    const points: number[] = []
    const index: number[] = []
    rings.forEach(({ centre, r, t }, i) => {
      const along = curve.getTangent(t)
      side = side.addScaledVector(along, -side.dot(along)).normalize()
      const other = along.clone().cross(side)
      for (let j = 0; j < sides; j++) {
        const a = (j / sides) * Math.PI * 2
        points.push(...centre.clone().addScaledVector(side, Math.cos(a) * r).addScaledVector(other, Math.sin(a) * r * flatten).toArray())
        if (i === 0) continue
        const [p, q] = [(i - 1) * sides, i * sides]
        const k = (j + 1) % sides
        index.push(p + j, p + k, q + j, p + k, q + k, q + j)
      }
    })
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
    geometry.setIndex(index)
    geometry.computeVertexNormals()
    const mesh = this.add(geometry, color, 0, 0, 0)
    if (!whole) mesh.userData.noInk = true
    return mesh
  }

  /** Thin plate with the given outline */
  plate(color: number, outline: readonly (readonly [number, number])[], depth = 0.03): THREE.Mesh {
    const shape = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)))
    const geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false })
    return this.add(geometry, color, 0, 0, 0)
  }

  star(color: number, size: number, at: Vec, points = 5, inner = 0.48): THREE.Mesh {
    const mesh = this.plate(color, Array.from({ length: points * 2 }, (_, i) => {
      const r = i % 2 ? size * inner : size
      const a = (i * Math.PI) / points
      return [Math.sin(a) * r, Math.cos(a) * r] as const
    }), size * 0.4)
    mesh.geometry.translate(0, 0, -size * 0.2)
    mesh.position.set(...at)
    return mesh
  }
}
