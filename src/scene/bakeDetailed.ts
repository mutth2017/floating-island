import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const surface = new THREE.MeshLambertMaterial({ vertexColors: true })
const ink = new THREE.MeshBasicMaterial({ color: 0x4a2c1a, side: THREE.BackSide })
surface.userData.shared = true
ink.userData.shared = true

/** Parts smaller than this get no ink line: it would only be noise on a phone */
const INK_MIN_RADIUS = 0.13
const GLOW = 1.55

/**
 * Like `bake`, for detailed buildings and animals: keeps round shapes smooth, shades every part from
 * dark at the bottom to light at the top, and adds an ink line around it. Two draw calls.
 */
export function bakeDetailed(model: THREE.Object3D, inkWidth = 0.026): THREE.Mesh {
  model.updateMatrixWorld(true)
  const parts: THREE.BufferGeometry[] = []
  const hulls: THREE.BufferGeometry[] = []
  const used = new Set<{ dispose(): void }>()
  model.traverse(obj => {
    if (!(obj instanceof THREE.Mesh)) return
    const source = obj.geometry as THREE.BufferGeometry
    const part = source.index ? source.toNonIndexed() : source.clone()
    part.applyMatrix4(obj.matrixWorld)
    for (const name of Object.keys(part.attributes)) {
      if (!['position', 'normal', 'color'].includes(name)) part.deleteAttribute(name)
    }
    const { glow, flat, noInk } = obj.userData
    paint(part, (obj.material as THREE.MeshStandardMaterial).color, glow === true, flat === true)
    parts.push(part)
    part.computeBoundingSphere()
    if (!noInk && part.boundingSphere!.radius > INK_MIN_RADIUS) hulls.push(hull(part, inkWidth))
    used.add(source).add(obj.material as THREE.Material)
  })
  const mesh = new THREE.Mesh(mergeGeometries(parts), surface)
  mesh.castShadow = true
  mesh.receiveShadow = true
  if (hulls.length > 0) mesh.add(new THREE.Mesh(mergeGeometries(hulls), ink))
  for (const item of [...parts, ...hulls, ...used]) item.dispose()
  return mesh
}

function paint(part: THREE.BufferGeometry, color: THREE.Color, glow: boolean, flat: boolean): void {
  part.computeBoundingBox()
  const { min, max } = part.boundingBox!
  const position = part.getAttribute('position')
  const own = part.getAttribute('color') as THREE.BufferAttribute | undefined
  const colors = new Float32Array(position.count * 3)
  const height = max.y - min.y
  for (let i = 0; i < position.count; i++) {
    const up = height > 0.12 ? (position.getY(i) - min.y) / height : 1
    const light = glow ? GLOW : flat ? 1 : 0.8 + 0.24 * up
    colors[i * 3] = color.r * light * (own?.getX(i) ?? 1)
    // Shade turns a little warm, as in the reference pictures
    colors[i * 3 + 1] = color.g * light * (own?.getY(i) ?? 1) * (glow || flat ? 1 : 0.96 + 0.04 * up)
    colors[i * 3 + 2] = color.b * light * (own?.getZ(i) ?? 1) * (glow || flat ? 1 : 0.94 + 0.06 * up)
  }
  part.setAttribute('color', new THREE.BufferAttribute(colors, 3))
}

/** The part, blown up a little along the mean normal of each corner */
function hull(part: THREE.BufferGeometry, width: number): THREE.BufferGeometry {
  const position = part.getAttribute('position')
  const normal = part.getAttribute('normal')
  const keys: string[] = []
  const corners = new Map<string, { sum: THREE.Vector3; seen: Set<string> }>()
  const round = (n: number) => Math.round(n * 1000)
  for (let i = 0; i < position.count; i++) {
    const key = `${round(position.getX(i))},${round(position.getY(i))},${round(position.getZ(i))}`
    keys.push(key)
    const corner = corners.get(key) ?? { sum: new THREE.Vector3(), seen: new Set<string>() }
    corners.set(key, corner)
    const n = new THREE.Vector3().fromBufferAttribute(normal, i)
    const direction = `${Math.round(n.x * 20)},${Math.round(n.y * 20)},${Math.round(n.z * 20)}`
    if (corner.seen.has(direction)) continue
    corner.seen.add(direction)
    corner.sum.add(n)
  }
  for (const corner of corners.values()) corner.sum.normalize()
  const out = new Float32Array(position.count * 3)
  const point = new THREE.Vector3()
  keys.forEach((key, i) => {
    point.fromBufferAttribute(position, i).addScaledVector(corners.get(key)!.sum, width).toArray(out, i * 3)
  })
  return new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(out, 3))
}
