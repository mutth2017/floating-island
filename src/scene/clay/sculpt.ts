import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { BOUNDS, Clay, type Field } from './clay'

/** Size of a grid step. Edges of stripes and spots are refined afterwards. */
const CELL = 0.045
/** The grid is asked in blocks; blocks far from the surface are skipped. */
const BLOCK = 6
const BOX = 0.2
const INK_WIDTH = 0.011
/** The clay is modelled a little larger than the other animals */
const SCALE = 0.88

const skin = new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0x2a2622, shininess: 22 })
const ink = new THREE.MeshBasicMaterial({ color: 0x4a2c1a, side: THREE.BackSide })
skin.userData.shared = true
ink.userData.shared = true

interface Shape { body: THREE.BufferGeometry; line: THREE.BufferGeometry }
const shapes = new Map<string, Shape>()

/** One smooth skin around the clay, with an ink line. Each animal is worked out once per visit. */
export function sculpt(id: string, model: (clay: Clay) => void): THREE.Mesh {
  let shape = shapes.get(id)
  if (!shape) {
    const clay = new Clay()
    model(clay)
    shape = work(clay)
    shapes.set(id, shape)
  }
  const mesh = new THREE.Mesh(shape.body, skin)
  mesh.castShadow = true
  mesh.receiveShadow = true
  mesh.add(new THREE.Mesh(shape.line, ink))
  return mesh
}

interface Net { points: number[]; index: number[] }

function work(clay: Clay): Shape {
  const net = surfaceNet(clay)
  const normals: number[] = [], colors: number[] = []
  const color = new THREE.Color()
  /** Quick fields for the surroundings of a point, shared by all points in the same small box */
  const boxes = new Map<number, Field>()
  const around = (x: number, y: number, z: number): Field => {
    const [i, j, k] = [Math.floor(x / BOX), Math.floor(y / BOX), Math.floor(z / BOX)] as const
    const key = (i + 50) * 10000 + (j + 50) * 100 + k + 50
    let field = boxes.get(key)
    if (!field) boxes.set(key, field = clay.nearby((i + 0.5) * BOX, (j + 0.5) * BOX, (k + 0.5) * BOX, BOX * 0.9 + 0.12))
    return field
  }
  /** Pulls a point exactly onto the surface and gives it its normal and colour */
  const finish = (v: number) => {
    let [x, y, z] = [net.points[v * 3]!, net.points[v * 3 + 1]!, net.points[v * 3 + 2]!]
    const field = around(x, y, z)
    const n = clay.normal(x, y, z, field)
    const d = field(x, y, z)
    if (Math.abs(d) < CELL) { x -= n.x * d; y -= n.y * d; z -= n.z * d }
    net.points[v * 3] = x; net.points[v * 3 + 1] = y; net.points[v * 3 + 2] = z
    normals.push(n.x, n.y, n.z)
    let shade = 0
    for (const [step, weight] of [[0.05, 0.9], [0.12, 0.8], [0.25, 0.5]] as const) {
      shade += Math.max(0, step - (step > 0.12 ? clay.distance : field)(x + n.x * step, y + n.y * step, z + n.z * step)) / step * weight
    }
    clay.color(x, y, z, color)
    plain.push(color.r, color.g, color.b)
    color.multiplyScalar(1 - Math.min(0.45, shade * 0.24))
    colors.push(color.r, color.g, color.b)
  }
  /** Colours without shade: these show where two colours meet */
  const plain: number[] = []
  for (let v = 0; v * 3 < net.points.length; v++) finish(v)

  const line = new THREE.BufferGeometry()
  line.setAttribute('position', new THREE.Float32BufferAttribute(net.points.map((p, i) => p + normals[i]! * INK_WIDTH), 3))
  line.setIndex(net.index)

  for (const contrast of [0.22, 0.6]) net.index = refine(net, plain, contrast, finish)

  const body = new THREE.BufferGeometry()
  body.setAttribute('position', new THREE.Float32BufferAttribute(net.points, 3))
  body.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
  body.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  body.setIndex(net.index)
  return { body: mergeGeometries([body, ...faceParts(clay)]).scale(SCALE, SCALE, SCALE), line: line.scale(SCALE, SCALE, SCALE) }
}

/** Splits the sides of triangles that run from one colour into another, so that edges come out crisp. */
function refine({ points, index }: Net, plain: readonly number[], contrast: number, finish: (v: number) => void): number[] {
  const middles = new Map<string, number>()
  const middle = (a: number, b: number): number => {
    const apart = Math.abs(plain[a * 3]! - plain[b * 3]!) + Math.abs(plain[a * 3 + 1]! - plain[b * 3 + 1]!) + Math.abs(plain[a * 3 + 2]! - plain[b * 3 + 2]!)
    if (apart < contrast) return -1
    const key = a < b ? `${a},${b}` : `${b},${a}`
    let m = middles.get(key)
    if (m === undefined) {
      m = points.length / 3
      for (let i = 0; i < 3; i++) points.push((points[a * 3 + i]! + points[b * 3 + i]!) / 2)
      finish(m)
      middles.set(key, m)
    }
    return m
  }
  const out: number[] = []
  for (let t = 0; t < index.length; t += 3) {
    let corner = [index[t]!, index[t + 1]!, index[t + 2]!]
    let mid = [middle(corner[0]!, corner[1]!), middle(corner[1]!, corner[2]!), middle(corner[2]!, corner[0]!)]
    const split = mid.filter(m => m >= 0).length
    if (split === 0) { out.push(...corner); continue }
    // Turn the triangle: one split side comes first, or the one whole side comes last
    while (split === 1 ? mid[0]! < 0 : split === 2 && mid[2]! >= 0) {
      corner = [corner[1]!, corner[2]!, corner[0]!]
      mid = [mid[1]!, mid[2]!, mid[0]!]
    }
    const [a, b, c] = corner as [number, number, number]
    const [ab, bc, ca] = mid as [number, number, number]
    if (split === 1) out.push(a, ab, c, ab, b, c)
    else if (split === 2) out.push(ab, b, bc, a, ab, bc, a, bc, c)
    else out.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca)
  }
  return out
}

/** Surface nets: one point in every cell that the surface passes through */
function surfaceNet(clay: Clay): Net {
  const nx = Math.ceil((BOUNDS.x * 2) / CELL), ny = Math.ceil(BOUNDS.y / CELL) + 3, nz = Math.ceil((BOUNDS.front + BOUNDS.back) / CELL)
  const px = (i: number) => -BOUNDS.x + i * CELL, py = (j: number) => (j - 2.5) * CELL, pz = (k: number) => -BOUNDS.back + k * CELL
  const at = (i: number, j: number, k: number) => i + nx * (j + ny * k)
  const grid = new Float32Array(nx * ny * nz)
  const reach = (BLOCK * CELL * Math.sqrt(3)) / 2
  for (let k0 = 0; k0 < nz; k0 += BLOCK) for (let j0 = 0; j0 < ny; j0 += BLOCK) for (let i0 = 0; i0 < nx; i0 += BLOCK) {
    const half = (BLOCK - 1) / 2
    const [x, y, z] = [px(i0 + half), py(j0 + half), pz(k0 + half)] as const
    const centre = clay.distance(x, y, z)
    const far = Math.abs(centre) > reach * 1.5
    const field: Field = far ? () => centre : clay.nearby(x, y, z, reach)
    for (let k = k0; k < Math.min(nz, k0 + BLOCK); k++) for (let j = j0; j < Math.min(ny, j0 + BLOCK); j++) for (let i = i0; i < Math.min(nx, i0 + BLOCK); i++) {
      grid[at(i, j, k)] = field(px(i), py(j), pz(k))
    }
  }

  const points: number[] = []
  const ids = new Int32Array(nx * ny * nz).fill(-1)
  const c8 = new Float32Array(8)
  for (let k = 0; k + 1 < nz; k++) for (let j = 0; j + 1 < ny; j++) for (let i = 0; i + 1 < nx; i++) {
    let inside = 0
    for (let c = 0; c < 8; c++) if ((c8[c] = grid[at(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))]!) < 0) inside++
    if (inside === 0 || inside === 8) continue
    let n = 0, sx = 0, sy = 0, sz = 0
    for (let c = 0; c < 8; c++) for (let bit = 1; bit < 8; bit *= 2) {
      if (c & bit) continue
      const a = c8[c]!, b = c8[c | bit]!
      if (a < 0 === b < 0) continue
      const t = a / (a - b)
      sx += (c & 1) + (bit === 1 ? t : 0); sy += ((c >> 1) & 1) + (bit === 2 ? t : 0); sz += (c >> 2) + (bit === 4 ? t : 0)
      n++
    }
    ids[at(i, j, k)] = points.length / 3
    points.push(px(i + sx / n), py(j + sy / n), pz(k + sz / n))
  }
  const index: number[] = []
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => {
    if (flip) index.push(a, c, b, a, d, c)
    else index.push(a, b, c, a, c, d)
  }
  for (let k = 1; k + 1 < nz; k++) for (let j = 1; j + 1 < ny; j++) for (let i = 1; i + 1 < nx; i++) {
    const here = grid[at(i, j, k)]! < 0
    const id = (a: number, b: number, c: number) => ids[at(i - a, j - b, k - c)]!
    if (here !== grid[at(i + 1, j, k)]! < 0) quad(id(0, 1, 1), id(0, 0, 1), id(0, 0, 0), id(0, 1, 0), !here)
    if (here !== grid[at(i, j + 1, k)]! < 0) quad(id(1, 0, 1), id(1, 0, 0), id(0, 0, 0), id(0, 0, 1), !here)
    if (here !== grid[at(i, j, k + 1)]! < 0) quad(id(1, 1, 0), id(0, 1, 0), id(0, 0, 0), id(1, 0, 0), !here)
  }
  return { points, index }
}

/** Eyes, nose, mouth and stars: small crisp pieces set into the skin */
function faceParts(clay: Clay): THREE.BufferGeometry[] {
  const list: THREE.BufferGeometry[] = []
  const piece = (color: number, geometry: THREE.BufferGeometry) => {
    geometry.deleteAttribute('uv')
    const n = geometry.getAttribute('position').count
    if (!geometry.index) geometry.setIndex(Array.from({ length: n }, (_, i) => i))
    const c = new THREE.Color(color)
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3))
    list.push(geometry)
  }
  const up = new THREE.Vector3(0, 0, 1)
  /** Flat pebble on the surface; dx, dy and out are measured on the skin */
  const pebble = (color: number, x: number, y: number, w: number, h: number, depth: number, dx = 0, dy = 0, out = 0) => {
    const at = clay.front(x, y)
    const n = clay.normal(at.x, at.y, at.z, clay.distance, 0.05)
    n.y *= 0.5
    const turn = new THREE.Quaternion().setFromUnitVectors(up, n.normalize())
    piece(color, new THREE.SphereGeometry(1, 10, 12, 0, Math.PI).scale(w, h, depth).translate(dx, dy, out).applyQuaternion(turn).translate(at.x, at.y, at.z))
  }
  for (const { x, y, size: s, iris } of clay.eyes) {
    pebble(0x24150f, x, y, 0.098 * s, 0.125 * s, 0.045 * s)
    if (iris !== undefined) {
      pebble(iris, x, y, 0.08 * s, 0.1 * s, 0.045 * s, 0, -0.006, 0.006)
      pebble(0x1a0f0b, x, y, 0.046 * s, 0.07 * s, 0.045 * s, 0, 0, 0.011)
    } else pebble(0x6b4330, x, y, 0.066 * s, 0.05 * s, 0.03 * s, 0, -0.052 * s, 0.015 * s)
    pebble(0xffffff, x, y, 0.034 * s, 0.04 * s, 0.018 * s, -0.03 * s, 0.05 * s, 0.043 * s)
    pebble(0xffffff, x, y, 0.016 * s, 0.018 * s, 0.012 * s, 0.034 * s, -0.04 * s, 0.043 * s)
  }
  if (clay.nose) pebble(clay.nose.color, 0, clay.nose.y, 0.06 * clay.nose.size, 0.042 * clay.nose.size, 0.04 * clay.nose.size)
  if (clay.smile) {
    const { y, width } = clay.smile
    for (const s of [-1, 1]) {
      const curve = new THREE.CatmullRomCurve3([0, 0.3, 0.65, 1].map(t => {
        const p = clay.front(s * t * width, y - Math.sin(t * Math.PI * 0.85) * width * 0.55)
        return p.setZ(p.z + 0.003)
      }))
      piece(0x5b2f1e, new THREE.TubeGeometry(curve, 8, 0.0095, 5))
    }
  }
  return list
}
