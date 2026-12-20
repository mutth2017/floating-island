import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { noise } from './buildingKit'

/** Blue above, warm haze below */
export function createSkyTexture(): THREE.Texture {
  const canvas = document.createElement('canvas')
  canvas.width = 4
  canvas.height = 512
  const c = canvas.getContext('2d')!
  const gradient = c.createLinearGradient(0, 0, 0, 512)
  for (const [at, color] of [[0, '#7cc0ea'], [0.4, '#a3d5f0'], [0.66, '#d9e6e6'], [0.82, '#f5d9cd'], [1, '#e8bfc6']] as const) gradient.addColorStop(at, color)
  c.fillStyle = gradient
  c.fillRect(0, 0, 4, 512)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

/** Place on screen (in island units from the middle), depth behind the island, size, and how it drifts */
const CLOUDS: readonly { x: number; y: number; behind: number; size: number; sway: number }[] = [
  { x: -7.5, y: 10.5, behind: 12, size: 1.5, sway: 0.5 },
  { x: 7.2, y: 12.2, behind: 14, size: 1.8, sway: -0.6 },
  { x: -1.5, y: 15.5, behind: 18, size: 0.9, sway: 0.8 },
  { x: -7, y: -11.5, behind: 14, size: 2.3, sway: 0.35 },
  { x: 7, y: -12, behind: 13, size: 2.5, sway: -0.35 },
  { x: -3, y: -15.5, behind: 11, size: 2.6, sway: -0.25 },
  { x: 3.5, y: -16.5, behind: 10, size: 2.7, sway: 0.3 },
  { x: -8, y: -18, behind: 8, size: 2.8, sway: 0.2 },
  { x: 8.5, y: -18.5, behind: 8, size: 2.8, sway: -0.2 },
]

/**
 * Clouds around the island. They keep their place on screen while the player looks around.
 * `drift` takes the time in seconds.
 */
export function createClouds(): { object: THREE.Group; drift(time: number): void; follow(camera: THREE.Camera): void } {
  const object = new THREE.Group()
  const material = new THREE.MeshBasicMaterial({ vertexColors: true })
  const clouds = CLOUDS.map(({ x, y, behind, size }, i) => {
    const cloud = new THREE.Mesh(puffs(i, y < 0), material)
    cloud.position.set(x, y, -behind)
    cloud.scale.setScalar(size)
    object.add(cloud)
    return cloud
  })
  return {
    object,
    follow(camera) {
      object.quaternion.copy(camera.quaternion)
      // Straight ahead of the camera, as far away as the middle of the island
      object.position.copy(camera.position).addScaledVector(camera.getWorldDirection(new THREE.Vector3()), camera.position.length())
    },
    drift(time) {
      clouds.forEach((cloud, i) => { cloud.position.x = CLOUDS[i]!.x + Math.sin(time * 0.06 + i) * CLOUDS[i]!.sway })
    },
  }
}

function puffs(seed: number, low: boolean): THREE.BufferGeometry {
  const light = new THREE.Color(low ? 0xfff0e2 : 0xfffaf4)
  const dark = new THREE.Color(low ? 0xeebfc0 : 0xf3cfc8)
  const sun = new THREE.Vector3(-0.45, 0.85, 0.3).normalize()
  const parts = Array.from({ length: 8 }, (_, i) => {
    const t = i / 7 - 0.5
    const r = 0.45 + 0.5 * Math.cos(t * 2.6) * (0.65 + noise(seed * 10 + i) * 0.5)
    const puff = new THREE.SphereGeometry(r, 16, 10)
    puff.translate(t * 3.6, r * 0.55 + (noise(seed + i * 3) - 0.5) * 0.25, (noise(seed * 5 + i) - 0.5) * 0.6)
    const normal = puff.getAttribute('normal')
    const colors = new Float32Array(normal.count * 3)
    const n = new THREE.Vector3()
    const color = new THREE.Color()
    for (let v = 0; v < normal.count; v++) {
      const facing = THREE.MathUtils.smoothstep(n.fromBufferAttribute(normal, v).dot(sun), -0.5, 0.75)
      color.lerpColors(dark, light, facing).toArray(colors, v * 3)
    }
    puff.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    return puff
  })
  const merged = mergeGeometries(parts)
  for (const part of parts) part.dispose()
  return merged
}
