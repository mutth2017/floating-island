import * as THREE from 'three'
import { bakeDetailed } from './bakeDetailed'
import { BuildingKit, C, noise, shade } from './buildingKit'

/** Directions around the island: 0 is the front, positive goes to the right, as seen from above */
const TURN = Math.PI * 2
/** The two streams run through the gaps beside the front plots, clear of the decorations */
export const STREAM_ANGLES = [-0.97, 0.97] as const
const STREAM_HALF_WIDTH = 0.42
const FALL_LENGTH = 7.5

/** The rim is not a perfect circle */
const rim = (a: number, radius: number) => radius + 0.16 * Math.sin(a * 3 + 1) + 0.1 * Math.sin(a * 7 + 2) + 0.05 * Math.sin(a * 13)

type Profile = (angle: number) => readonly (readonly [radius: number, y: number])[]

/** Surface made by walking a profile around the island. Points go outwards, then down. */
function around(profile: Profile, steps = 120): THREE.BufferGeometry {
  const points: number[] = []
  const index: number[] = []
  const n = profile(0).length
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * TURN
    for (const [r, y] of profile(a)) points.push(Math.sin(a) * r, y, Math.cos(a) * r)
    const next = ((i + 1) % steps) * n
    for (let j = 0; j + 1 < n; j++) {
      const [p, q] = [i * n + j, next + j]
      index.push(p, p + 1, q + 1, p, q + 1, q)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}

/** Grass, paths and streams. `y` 0 is the height the buildings stand on. */
function createTop(radius: number, pathRadius: number): THREE.Mesh {
  const k = new BuildingKit()
  const layer = (color: number, inner: (a: number) => number, outer: (a: number) => number, y: number) =>
    k.flat(k.plain(k.add(around(a => [[inner(a), y], [outer(a), y]]), color, 0, 0, 0)))
  layer(C.grass, () => 0, a => rim(a, radius), 0)
  // Lighter lawn towards the rim
  layer(0xb2d66c, a => rim(a, radius) - 0.55 - 0.12 * Math.sin(a * 9), a => rim(a, radius), 0.004)

  const wave = (a: number, side: number) => 0.07 * Math.sin(a * 5 + side) + 0.04 * Math.sin(a * 11 + side * 2)
  const inner = (a: number) => pathRadius - 0.62 + wave(a, 1)
  const outer = (a: number) => pathRadius + 0.66 + wave(a, 4)
  layer(0xc9a767, a => inner(a) - 0.07, a => outer(a) + 0.07, 0.008)
  layer(0xefd6a0, inner, outer, 0.013)
  for (let i = 0; i < 34; i++) {
    const a = noise(i) * TURN
    const r = pathRadius + (noise(i + 50) - 0.5) * 1
    k.disc(noise(i + 90) > 0.5 ? 0xdcbd80 : 0xf8e6bd, 0.1 + noise(i + 20) * 0.12, 0.06 + noise(i + 30) * 0.06, Math.sin(a) * r, 0.018, Math.cos(a) * r)
  }

  for (const a of STREAM_ANGLES) k.at(0, 0, 0, a, () => {
    const from = 6
    const to = rim(a, radius) + 0.02
    const middle = (from + to) / 2
    for (const [color, grow, y] of [[0x8c8378, 0.09, 0.012], [0x3fa6dc, 0, 0.02]] as const) {
      k.patch(color, (STREAM_HALF_WIDTH + grow) * 2, to - from, 0, y, middle)
      k.disc(color, STREAM_HALF_WIDTH + grow + 0.1, 0.45 + grow, 0, y + 0.001, from)
    }
    for (const [x, z] of [[-0.15, 6.2], [0.16, 6.7], [-0.1, 7.3], [0.12, 7.8]] as const) k.patch(0xbfe9f8, 0.05, 0.3, x, 0.027, z)
  })

  // Tufts and small flowers
  for (let i = 0; i < 90; i++) {
    const a = noise(i + 200) * TURN
    const r = 4.3 + noise(i + 300) * (radius - 4.8)
    const [x, z] = [Math.sin(a) * r, Math.cos(a) * r]
    if (i % 3) k.disc(0x8dbb4a, 0.12, 0.05, x, 0.009, z)
    else for (const [dx, dz] of [[0, 0], [0.1, 0.05], [-0.06, 0.09]] as const) k.disc([0xffffff, 0xffe27a, 0xf9b3cb][i % 9 / 3]!, 0.045, 0.04, x + dx, 0.02, z + dz)
  }
  const mesh = bakeDetailed(k.group)
  mesh.castShadow = false
  return mesh
}

/** Radius and depth of the rock, from the grass down to the tip */
const ROCK: readonly (readonly [number, number])[] = [[0.96, -0.3], [0.97, -1.7], [0.94, -3.7], [0.83, -6.2], [0.63, -8.8], [0.36, -11.2], [0, -13]]

function createCliffs(radius: number): THREE.Mesh {
  const k = new BuildingKit()
  k.plain(k.add(around(a => ROCK.map(([r, y]) => [rim(a, radius) * r * 0.97, y] as const), 60), 0x5f4332, 0, 0, 0))
  const BROWN = [0x9a6f4e, 0x8a6145, 0xa87c58, 0x7d583f]
  for (let row = 0; row < ROCK.length - 1; row++) {
    const [r0, y0] = ROCK[row]!
    const [r1, y1] = ROCK[row + 1]!
    const height = Math.hypot((r1 - r0) * radius, y1 - y0)
    const r = ((r0 + r1) / 2) * radius
    const count = Math.max(4, Math.round((r * TURN) / (1.5 + row * 0.12)))
    for (let i = 0; i < count; i++) {
      const id = row * 100 + i
      const a = ((i + (row % 2) / 2 + (noise(id) - 0.5) * 0.35) / count) * TURN
      const width = ((r * TURN) / count) * (0.62 + noise(id + 7) * 0.16)
      k.at(Math.sin(a) * rim(a, r) * 0.97, (y0 + y1) / 2 + (row === 0 ? -0.35 : (noise(id + 3) - 0.5) * 0.4), Math.cos(a) * rim(a, r) * 0.97, a, () => {
        const stone = k.add(new THREE.DodecahedronGeometry(1), shade(BROWN[Math.floor(noise(id + 5) * 4)]!, 1.12 - row * 0.05), 0, 0, 0)
        stone.scale.set(width, height * (0.56 + noise(id + 9) * 0.14), 0.62)
        stone.rotation.set(Math.atan2((r0 - r1) * radius, y0 - y1), 0, (noise(id + 11) - 0.5) * 0.5)
      })
    }
  }
  // Grass that hangs over the edge
  const droop = (a: number) => 0.34 + 0.2 * Math.abs(Math.sin(a * 21)) + 0.16 * Math.abs(Math.sin(a * 8 + 1))
  k.add(around(a => {
    const r = rim(a, radius)
    return [[r - 0.02, 0], [r + 0.12, -0.08], [r + 0.15, -0.22], [r + 0.08, -droop(a)], [r - 0.2, -droop(a) + 0.06]]
  }, 240), 0x86b843, 0, 0, 0)
  // Vines
  for (const [i, a] of [0.15, 0.5, 1.5, 2.2, 2.9, 3.7, 4.4, 5.1, 5.85].entries()) {
    const r = rim(a, radius) + 0.14
    const length = 4 + Math.floor(noise(i + 70) * 5)
    for (let j = 0; j < length; j++) {
      const sway = Math.sin(j * 0.9 + i) * 0.02
      const at: readonly [number, number, number] = [Math.sin(a + sway) * r, -0.6 - j * 0.24, Math.cos(a + sway) * r]
      k.plain(k.box(0x4d7a31, 0.04, 0.28, 0.04, ...at))
      const leaf = k.plain(k.ball(j % 2 ? 0x6ea63c : 0x5b9437, 0.1, at[0], at[1], at[2], 0))
      leaf.scale.set(1.2, 0.7, 1)
    }
  }
  const mesh = bakeDetailed(k.group, 0.04)
  mesh.castShadow = false
  mesh.receiveShadow = false
  return mesh
}

/** Trees, lamps, stones and bridges between the plots */
function createScenery(): THREE.Mesh {
  const k = new BuildingKit()
  const gaps = Array.from({ length: 7 }, (_, i) => (i / 7) * TURN)
  const place = (a: number, r: number, draw: (x: number, z: number) => void) => draw(Math.sin(a) * r, Math.cos(a) * r)
  const pine = (x: number, z: number, size: number) => {
    k.tube(C.darkWood, 0.07 * size, 0.09 * size, 0.35 * size, x, 0, z, 6)
    for (let i = 0; i < 3; i++) k.cone(shade(0x3f8449, 0.9 + i * 0.12), (0.46 - i * 0.1) * size, 0.58 * size, x, (0.28 + i * 0.32) * size, z, 9)
  }
  const lamp = (x: number, z: number) => {
    k.tube(0x3e4148, 0.1, 0.13, 0.1, x, 0, z, 8)
    k.plain(k.tube(0x3e4148, 0.03, 0.04, 0.85, x, 0.1, z, 6))
    k.light(k.box(C.glow, 0.17, 0.2, 0.17, x, 0.95, z))
    k.pyramid(0x3e4148, 0.28, 0.13, 0.28, x, 1.15, z)
  }
  gaps.forEach((a, i) => {
    if (i === 0) return // the front stays open
    const stream = STREAM_ANGLES.some(s => Math.abs(Math.atan2(Math.sin(a - s), Math.cos(a - s))) < 0.3)
    place(a, 4.35, lamp)
    if (stream) return
    place(a, 7.35, (x, z) => k.roundTree(x, z, 1.55))
    place(a + 0.13, 7.6, (x, z) => (i % 2 ? pine(x, z, 1.15) : k.roundTree(x, z, 1.1, 0x6aa83f)))
    place(a - 0.12, 7.7, (x, z) => pine(x, z, 1.25))
    place(a + 0.03, 6.5, (x, z) => k.bush(x, z, 1.3))
  })
  // Low plants behind each plot, at the very rim
  for (let i = 0; i < 7; i++) {
    const a = ((i + 0.5) / 7) * TURN
    for (const d of [-0.11, 0.1]) place(a + d, 7.75, (x, z) => k.bush(x, z, 1.2, i % 2 ? C.leaf : 0x6aa83f))
    if (i % 2) place(a, 7.75, (x, z) => k.rock(x, z, 1.4))
  }
  for (const a of STREAM_ANGLES) k.at(0, 0, 0, a, () => {
    for (const side of [-1, 1]) {
      for (let i = 0; i < 6; i++) k.rock(side * (STREAM_HALF_WIDTH + 0.1 + noise(i + side * 9) * 0.05), 6.05 + i * 0.42, 0.75 + noise(i * 3 + side) * 0.45)
      k.bush(side * (STREAM_HALF_WIDTH + 0.36), 7.75, 1)
    }
    k.rock(-0.2, 5.6, 0.9)
    k.rock(0.15, 5.55, 1.1)
    // Stone bridge
    const n = 7
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n - 0.5
      const y = 0.02 + Math.cos(t * Math.PI) * 0.26
      const tilt = -Math.sin(t * Math.PI) * 0.6
      k.box(shade(0xb9b2a6, 0.92 + (i % 3) * 0.07), 1.36 / n + 0.02, 0.1, 0.5, t * 1.36, y, 6.85).rotation.z = tilt
      for (const z of [-0.26, 0.26]) k.box(shade(0xa39c91, 0.95 + (i % 2) * 0.1), 1.36 / n + 0.02, 0.17, 0.1, t * 1.36, y + 0.07, 6.85 + z).rotation.z = tilt
    }
  })
  return bakeDetailed(k.group)
}

/** Everything that stands still. Stand it at ground height. */
export function createTownIsland(radius: number, pathRadius: number): THREE.Group {
  const group = new THREE.Group()
  group.add(createTop(radius, pathRadius), createCliffs(radius), createScenery())
  return group
}

/** Two waterfalls over the rim. `flow` moves the water by some seconds. */
export function createWaterfalls(radius: number): { object: THREE.Group; flow(dt: number): void } {
  const texture = new THREE.CanvasTexture(drawWater())
  texture.colorSpace = THREE.SRGBColorSpace
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  const material = new THREE.MeshBasicMaterial({ map: texture, vertexColors: true, transparent: true, side: THREE.DoubleSide, depthWrite: false })
  const object = new THREE.Group()
  for (const a of STREAM_ANGLES) {
    const fall = new THREE.Mesh(fallGeometry(rim(a, radius)), material)
    fall.rotation.y = a
    object.add(fall)
  }
  return {
    object,
    flow(dt) {
      texture.offset.y = (texture.offset.y + dt * 0.45) % 1
    },
  }
}

function fallGeometry(edge: number): THREE.BufferGeometry {
  const rows = 24
  const points: number[] = []
  const uv: number[] = []
  const colors: number[] = []
  const index: number[] = []
  for (let i = 0; i <= rows; i++) {
    const t = i / rows
    // Out over the grass, then straight down, a little wider on the way
    const out = edge - 0.15 + 0.5 * Math.min(1, Math.sqrt(t * 8))
    const y = 0.035 - FALL_LENGTH * Math.pow(t, 1.35)
    const half = STREAM_HALF_WIDTH * (1 + t * 0.35)
    for (let j = 0; j <= 4; j++) {
      const s = j / 4 - 0.5
      points.push(s * 2 * half, y, out - s * s * 0.3)
      uv.push(j / 4, (1 - t) * 2.5)
      colors.push(1, 1, 1, t < 0.55 ? 0.95 : 0.95 * (1 - (t - 0.55) / 0.45))
      if (i < rows && j < 4) {
        const p = i * 5 + j
        index.push(p, p + 5, p + 6, p, p + 6, p + 1)
      }
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4))
  geometry.setIndex(index)
  return geometry
}

function drawWater(): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = 64
  canvas.height = 128
  const c = canvas.getContext('2d')!
  c.fillStyle = '#6cc4ea'
  c.fillRect(0, 0, 64, 128)
  for (let i = 0; i < 26; i++) {
    c.fillStyle = ['#a9e1f6', '#e6f8fd', '#4fb0de'][i % 3]!
    const x = noise(i) * 62
    const y = noise(i + 40) * 128
    const h = 24 + noise(i + 80) * 50
    // Drawn twice so that the picture repeats without a seam
    for (const dy of [0, -128]) c.fillRect(x, y + dy, 2 + noise(i + 60) * 4, h)
  }
  return canvas
}
