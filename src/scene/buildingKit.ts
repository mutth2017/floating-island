import * as THREE from 'three'
import { Kit } from './kit'

export const C = {
  cream: 0xfaedd0, white: 0xfffaf0, stone: 0xc9c0b2, darkStone: 0x9c958c, wood: 0xa9713c, darkWood: 0x74431f,
  plank: 0xc08a50, glow: 0xffd56b, glass: 0x8fd0e6, gold: 0xf6bb2c, water: 0x3fa6dc, grass: 0xa2cb5e, soil: 0x98633a,
  leaf: 0x55993c, darkLeaf: 0x3d7d3b, sand: 0xe9cd96, pink: 0xf9a3c0, navy: 0x2f4474,
  green: 0x2f9552, terracotta: 0xd06a3e, teal: 0x2f9aa0, straw: 0xe0a23c, red: 0xdb4a3c, blue: 0x3b8fd0,
} as const

type Axis = 'x' | 'z'

/** Repeatable scatter, so a model looks the same every time */
export const noise = (n: number) => {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453
  return s - Math.floor(s)
}

/** Parts for the detailed buildings of phase 2. The front is +z and `y` is the bottom, as in Kit. */
export class BuildingKit extends Kit {
  private parent: THREE.Object3D = this.group

  override add(geometry: THREE.BufferGeometry, color: number, x: number, y: number, z: number): THREE.Mesh {
    const mesh = super.add(geometry, color, x, y, z)
    this.parent.add(mesh)
    return mesh
  }

  /** Builds `draw` in its own place, turned by `turn` around the vertical axis */
  at(x: number, y: number, z: number, turn: number, draw: () => void, size = 1): void {
    const outer = this.parent
    const group = new THREE.Group()
    group.position.set(x, y, z)
    group.rotation.y = turn
    group.scale.setScalar(size)
    outer.add(group)
    this.parent = group
    draw()
    this.parent = outer
  }

  /** Colour that does not get darker towards the bottom */
  flat(mesh: THREE.Mesh): THREE.Mesh {
    mesh.userData.flat = true
    return mesh
  }

  plain(mesh: THREE.Mesh): THREE.Mesh {
    mesh.userData.noInk = true
    return mesh
  }

  light(mesh: THREE.Mesh): THREE.Mesh {
    mesh.userData.glow = true
    return this.plain(mesh)
  }

  // ---- Ground ----

  /** Ground plate. Everything drawn after it stands on top. */
  ground(kind: 'stone' | 'grass' | 'dirt' | 'water', w: number, d: number): void {
    const edge = { stone: C.darkStone, grass: C.soil, dirt: C.wood, water: C.soil }[kind]
    const top = { stone: 0xd8cfc0, grass: C.grass, dirt: C.sand, water: C.water }[kind]
    this.flat(this.box(edge, w, 0.1, d))
    this.flat(this.plain(this.box(top, w, 0.05, d, 0, 0.09)))
    if (kind === 'stone') {
      const nx = Math.round(w / 0.45)
      const nz = Math.round(d / 0.45)
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        if (noise(i * 9 + j) < 0.45) continue
        this.patch(noise(i + j * 7) > 0.5 ? 0xcac0b0 : 0xe4dccd, w / nx - 0.04, d / nz - 0.04, (i + 0.5) * w / nx - w / 2, 0.142, (j + 0.5) * d / nz - d / 2)
      }
    }
    const standing = new THREE.Group()
    standing.position.y = 0.14
    this.parent.add(standing)
    this.parent = standing
  }

  /** Flat colour on the ground */
  patch(color: number, w: number, d: number, x: number, y: number, z: number): THREE.Mesh {
    const geometry = new THREE.PlaneGeometry(w, d)
    geometry.rotateX(-Math.PI / 2)
    return this.flat(this.plain(this.add(geometry, color, x, y, z)))
  }

  disc(color: number, rx: number, rz: number, x: number, y: number, z: number): THREE.Mesh {
    const geometry = new THREE.CircleGeometry(1, 20)
    geometry.rotateX(-Math.PI / 2)
    const mesh = this.flat(this.plain(this.add(geometry, color, x, y, z)))
    mesh.scale.set(rx, 1, rz)
    return mesh
  }

  // ---- Roofs ----

  /** Rows of tiles on a slope from the eave (z = run, y = 0) up to the ridge (z = 0, y = rise) */
  private tiles(color: number, bottomW: number, topW: number, run: number, rise: number): THREE.Mesh {
    const length = Math.hypot(run, rise)
    const rows = Math.max(2, Math.round(length / 0.21))
    const points: number[] = []
    const colors: number[] = []
    const lift = (x: number, s: number, up: number): [number, number, number] =>
      [x, rise * s + (up * run) / length, run * (1 - s) + (up * rise) / length]
    const quad = (a: number[], b: number[], c: number[], d: number[], shade: number) => {
      points.push(...a, ...b, ...c, ...a, ...c, ...d)
      for (let i = 0; i < 6; i++) colors.push(shade, shade, shade)
    }
    for (let row = 0; row < rows; row++) {
      const s0 = row / rows
      const s1 = (row + 1) / rows
      const w0 = bottomW + (topW - bottomW) * s0
      const w1 = bottomW + (topW - bottomW) * s1
      const cols = Math.max(1, Math.round(w0 / 0.25))
      const shift = row % 2 ? 0.5 : 0
      for (let col = 0; col < cols + shift; col++) {
        const from = Math.max(0, (col - shift) / cols) - 0.5
        const to = Math.min(1, (col + 1 - shift) / cols) - 0.5
        const shade = 0.84 + 0.26 * noise(row * 31 + col * 7 + color % 97)
        const gap = 0.012
        const a = lift(from * w0 + gap, s0, 0.075)
        const b = lift(to * w0 - gap, s0, 0.075)
        quad(a, b, lift(to * w1 - gap, s1, 0.03), lift(from * w1 + gap, s1, 0.03), shade)
        quad(lift(from * w0 + gap, s0, 0.02), lift(to * w0 - gap, s0, 0.02), b, a, shade * 0.55)
      }
    }
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
    geometry.computeVertexNormals()
    return this.plain(this.add(geometry, color, 0, 0, 0))
  }

  /** Tiled roof over a w x d body, with the wall filled in under it. `ridge` is its direction. */
  roof(color: number, wall: number, w: number, h: number, d: number, x: number, y: number, z: number, ridge: Axis = 'x', over = 0.14): void {
    const long = ridge === 'x' ? w : d
    const deep = ridge === 'x' ? d : w
    this.at(x, y, z, ridge === 'x' ? 0 : Math.PI / 2, () => {
      this.gable(wall, long, h, deep)
      const run = deep / 2 + over
      const rise = (h * run) / (deep / 2)
      const length = Math.hypot(run, rise)
      const tilt = Math.atan2(rise, run)
      const eave = h - rise
      for (const side of [0, Math.PI]) this.at(0, 0.05, 0, side, () => {
        const slab = this.box(shade(color, 0.72), long + over * 2, 0.06, length, 0, 0, 0)
        slab.position.set(0, eave + rise / 2, run / 2)
        slab.rotation.x = tilt
        this.tiles(color, long + over * 2, long + over * 2, run, rise).position.y = eave
      })
      const thick = Math.min(0.065, 0.03 + deep * 0.025)
      const bar = this.tube(shade(color, 0.85), thick, thick, long + over * 2 + 0.06, 0, 0, 0, 6)
      bar.rotation.z = Math.PI / 2
      bar.position.set(0, h + 0.1, 0)
    })
  }

  /** Box whose top is tw x td */
  frustum(color: number, w: number, h: number, d: number, tw: number, td: number, x = 0, y = 0, z = 0): THREE.Mesh {
    const geometry = new THREE.BoxGeometry(1, h, 1).toNonIndexed()
    const p = geometry.getAttribute('position')
    for (let i = 0; i < p.count; i++) {
      const top = p.getY(i) > 0
      p.setX(i, p.getX(i) * (top ? tw : w))
      p.setZ(i, p.getZ(i) * (top ? td : d))
    }
    geometry.computeVertexNormals()
    return this.add(geometry, color, x, y + h / 2, z)
  }

  /** Tiled roof that leans in on all four sides, up to a flat top of tw x td */
  hipRoof(color: number, w: number, h: number, d: number, tw: number, td: number, x: number, y: number, z: number): void {
    this.at(x, y, z, 0, () => {
      this.frustum(shade(color, 0.7), w, h, d, Math.max(tw, 0.01), Math.max(td, 0.01))
      for (const front of [0, Math.PI]) {
        this.at(0, 0, 0, front, () => { this.tiles(color, w, tw, (d - td) / 2, h).position.z = td / 2 })
        this.at(0, 0, 0, front + Math.PI / 2, () => { this.tiles(color, d, td, (w - tw) / 2, h).position.z = tw / 2 })
      }
    })
  }

  /** Round pointed roof with rings of tiles */
  roundRoof(color: number, r: number, h: number, x: number, y: number, z: number): void {
    const rings = 4
    for (let i = 0; i < rings; i++) {
      const at = i / rings
      const ring = this.tube(shade(color, i % 2 ? 0.9 : 1.04), r * (1 - at - 1 / rings) + 0.02, r * (1 - at) + 0.03, h / rings, x, y + at * h, z, 12)
      if (i > 0) this.plain(ring)
    }
  }

  // ---- Parts of a house ----

  /** Walls with a stone foot */
  walls(color: number, w: number, h: number, d: number, x = 0, y = 0, z = 0, foot: number = C.darkStone): void {
    this.box(color, w, h, d, x, y, z)
    this.box(foot, w + 0.08, 0.14, d + 0.08, x, y, z)
  }

  /** On a front wall whose surface is at z. `y` is the bottom of the pane. */
  window(x: number, y: number, z: number, w = 0.32, h = 0.4, options: { arch?: boolean; flowers?: boolean; frame?: number; pane?: number } = {}): void {
    const frame = options.frame ?? C.wood
    this.plain(this.box(frame, w + 0.1, h + 0.1, 0.05, x, y - 0.05, z + 0.01))
    this.light(this.box(options.pane ?? C.glow, w, h, 0.03, x, y, z + 0.035))
    if (options.arch) {
      const top = this.plain(this.tube(frame, w / 2 + 0.05, w / 2 + 0.05, 0.05, x, 0, z + 0.01, 12))
      top.rotation.x = Math.PI / 2
      top.position.y = y + h
      const pane = this.light(this.tube(options.pane ?? C.glow, w / 2, w / 2, 0.03, x, 0, z + 0.035, 12))
      pane.rotation.x = Math.PI / 2
      pane.position.y = y + h
    }
    const full = h + (options.arch ? w / 2 : 0)
    this.plain(this.box(frame, 0.03, full, 0.03, x, y, z + 0.05))
    this.plain(this.box(frame, w, 0.03, 0.03, x, y + h * 0.55, z + 0.05))
    if (!options.flowers) return
    this.plain(this.box(C.darkWood, w + 0.14, 0.1, 0.13, x, y - 0.12, z + 0.08))
    for (let i = 0; i < 3; i++) this.plain(this.ball([C.leaf, C.red, C.leaf][i]!, 0.065, x + (i - 1) * 0.13, y - 0.05, z + 0.09))
  }

  door(x: number, z: number, w = 0.36, h = 0.62, color: number = C.darkWood, arch = false): void {
    this.plain(this.box(C.wood, w + 0.12, h + (arch ? 0 : 0.06), 0.06, x, 0, z + 0.01))
    this.plain(this.box(color, w, h, 0.05, x, 0, z + 0.035))
    if (arch) for (const [c, r, dz] of [[C.wood, w / 2 + 0.06, 0.01], [color, w / 2, 0.035]] as const) {
      const top = this.plain(this.tube(c, r, r, 0.055, x, 0, z + dz, 12))
      top.rotation.x = Math.PI / 2
      top.position.y = h
    }
    this.plain(this.ball(C.gold, 0.035, x + w * 0.3, h * 0.45, z + 0.08))
    this.box(C.stone, w + 0.24, 0.07, 0.22, x, 0, z + 0.13)
  }

  chimney(x: number, y: number, z: number, h = 0.55): void {
    this.box(0xbfae9c, 0.24, h, 0.24, x, y, z)
    this.box(0xa3917f, 0.32, 0.09, 0.32, x, y + h, z)
  }

  /** Small window house on a roof, looking to the front */
  dormer(color: number, wall: number, x: number, y: number, z: number, size = 1): void {
    this.at(x, y, z, 0, () => {
      this.box(wall, 0.42, 0.36, 0.6, 0, 0, -0.3)
      this.roof(color, wall, 0.42, 0.24, 0.6, 0, 0.36, -0.3, 'z', 0.07)
      this.window(0, 0.08, 0, 0.2, 0.22)
    }, size)
  }

  /** Striped cloth that comes down towards the front. `z` is its back edge, `y` the height there. */
  awning(colors: readonly [number, number], w: number, d: number, x: number, y: number, z: number, drop = 0.22): void {
    const n = Math.max(5, Math.round(w / 0.2) | 1)
    const length = Math.hypot(d, drop)
    this.at(x, y, z, 0, () => {
      const back = this.box(C.darkWood, w - 0.02, 0.03, length - 0.04)
      back.position.set(0, -drop / 2 - 0.02, d / 2)
      back.rotation.x = Math.atan2(drop, d)
      for (let i = 0; i < n; i++) {
        const dx = ((i + 0.5) / n - 0.5) * w
        const cloth = this.plain(this.box(colors[i % 2]!, w / n, 0.045, length))
        cloth.position.set(dx, -drop / 2, d / 2)
        cloth.rotation.x = Math.atan2(drop, d)
        const edge = this.plain(this.tube(colors[i % 2]!, w / n / 2, w / n / 2, 0.035, dx, 0, d, 8))
        edge.rotation.x = Math.PI / 2
        edge.position.y = -drop - 0.02
      }
    })
  }

  // ---- Plants and small things ----

  bush(x: number, z: number, size = 1, color: number = C.leaf, y = 0): void {
    this.ball(color, 0.2 * size, x, y - 0.04, z, 1)
    this.ball(shade(color, 1.1), 0.14 * size, x + 0.15 * size, y - 0.03, z + 0.06 * size, 1)
    this.ball(shade(color, 0.92), 0.14 * size, x - 0.14 * size, y - 0.03, z + 0.04 * size, 1)
  }

  roundTree(x: number, z: number, size = 1, color: number = C.leaf): void {
    this.tube(C.darkWood, 0.05 * size, 0.09 * size, 0.6 * size, x, 0, z, 6)
    this.crown(x, z, 0.42 * size, size, color)
  }

  private crown(x: number, z: number, y: number, size: number, color: number): void {
    this.ball(color, 0.34 * size, x, y, z, 1)
    this.ball(shade(color, 0.93), 0.25 * size, x - 0.26 * size, y - 0.02, z + 0.06 * size, 1)
    this.ball(shade(color, 0.97), 0.25 * size, x + 0.26 * size, y, z + 0.04 * size, 1)
    this.ball(shade(color, 1.1), 0.24 * size, x + 0.03 * size, y + 0.32 * size, z + 0.05 * size, 1)
  }

  blossom(x: number, z: number, size = 1): void {
    this.tube(C.darkWood, 0.05 * size, 0.1 * size, 0.5 * size, x, 0, z, 6)
    for (const side of [-1, 1]) {
      const branch = this.plain(this.tube(C.darkWood, 0.03 * size, 0.05 * size, 0.45 * size, x + side * 0.13 * size, 0.3 * size, z, 5))
      branch.rotation.z = -side * 0.7
    }
    this.crown(x, z, 0.48 * size, size, C.pink)
    this.plain(this.ball(0xffd3e0, 0.15 * size, x - 0.12 * size, 0.98 * size, z + 0.2 * size, 1))
    this.plain(this.ball(0xffd3e0, 0.12 * size, x + 0.27 * size, 0.78 * size, z + 0.2 * size, 1))
  }

  cypress(x: number, z: number, size = 1, potted = false): void {
    if (potted) this.tube(C.terracotta, 0.13 * size, 0.1 * size, 0.16 * size, x, 0, z, 8)
    else this.tube(C.darkWood, 0.04 * size, 0.05 * size, 0.2 * size, x, 0, z, 6)
    const leaves = this.ball(C.darkLeaf, 0.2 * size, x, 0, z, 1)
    leaves.scale.y = 1.9
    leaves.position.y = (0.12 + 0.38) * size
  }

  pot(x: number, z: number, size = 1, flower?: number): void {
    this.tube(C.terracotta, 0.13 * size, 0.09 * size, 0.18 * size, x, 0, z, 8)
    this.ball(C.leaf, 0.14 * size, x, 0.13 * size, z, 1)
    if (flower !== undefined) for (const [dx, dz] of [[-0.07, 0.07], [0.08, 0.05], [0, -0.04]] as const) {
      this.plain(this.ball(flower, 0.045 * size, x + dx * size, 0.32 * size, z + dz * size))
    }
  }

  /** Raised bed. `flowers` in turn, or leafy plants when left out. */
  bed(x: number, z: number, w: number, d: number, flowers?: readonly number[], edge: number = C.darkWood): void {
    this.box(edge, w, 0.15, d, x, 0, z)
    this.plain(this.box(0x6b4429, w - 0.08, 0.02, d - 0.08, x, 0.145, z))
    const nx = Math.max(2, Math.round(w / 0.2))
    const nz = Math.max(1, Math.round(d / 0.22))
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const px = x + ((i + 0.5) / nx - 0.5) * (w - 0.08)
      const pz = z + ((j + 0.5) / nz - 0.5) * (d - 0.08)
      this.plain(this.ball(noise(i + j * 5) > 0.5 ? C.leaf : 0x72b347, 0.085, px, 0.12, pz))
      if (flowers) this.plain(this.ball(flowers[(i + j) % flowers.length]!, 0.06, px, 0.23, pz + 0.02))
    }
  }

  rock(x: number, z: number, size = 1, color = 0xa5a29d): void {
    const rock = this.add(new THREE.DodecahedronGeometry(0.17 * size), noise(x * 13 + z * 7) > 0.5 ? color : shade(color, 0.88), x, 0.07 * size, z)
    rock.rotation.set(x * 5, z * 7, x + z)
  }

  fence(x: number, z: number, length: number, turn = 0): void {
    this.at(x, 0, z, turn, () => {
      const n = Math.max(2, Math.round(length / 0.24) + 1)
      for (let i = 0; i < n; i++) {
        this.box(C.wood, 0.09, 0.34, 0.07, (i / (n - 1) - 0.5) * length, 0, 0)
        this.plain(this.cone(C.wood, 0.062, 0.07, (i / (n - 1) - 0.5) * length, 0.34, 0, 4))
      }
      this.plain(this.box(C.plank, length, 0.06, 0.04, 0, 0.09, 0.045))
      this.plain(this.box(C.plank, length, 0.06, 0.04, 0, 0.22, 0.045))
    })
  }

  crate(x: number, z: number, size = 1, fruit?: number, y = 0): void {
    this.box(C.plank, 0.36 * size, 0.24 * size, 0.32 * size, x, y, z)
    this.plain(this.box(C.darkWood, 0.37 * size, 0.03 * size, 0.33 * size, x, y + 0.11 * size, z))
    if (fruit === undefined) return
    for (const [dx, dz] of [[-0.09, 0.06], [0.09, 0.06], [0, -0.07]] as const) {
      this.plain(this.ball(fruit, 0.095 * size, x + dx * size, y + 0.18 * size, z + dz * size, 1))
    }
  }

  barrel(x: number, z: number, size = 1): void {
    this.tube(C.wood, 0.16 * size, 0.13 * size, 0.2 * size, x, 0, z, 10)
    this.tube(C.wood, 0.13 * size, 0.16 * size, 0.2 * size, x, 0.2 * size, z, 10)
    this.plain(this.tube(0x5d5a5c, 0.168 * size, 0.168 * size, 0.05 * size, x, 0.175 * size, z, 10))
    this.plain(this.tube(0x6f4524, 0.11 * size, 0.11 * size, 0.02, x, 0.395 * size, z, 10))
  }

  flag(color: number, x: number, y: number, z: number, h = 0.5): void {
    this.plain(this.tube(0x8b8f96, 0.02, 0.025, h, x, y, z, 5))
    const cloth = new THREE.BufferGeometry()
    const p = [0, 0, 0, 0.3, -0.09, 0, 0, -0.18, 0]
    cloth.setAttribute('position', new THREE.Float32BufferAttribute([...p, ...p.slice(0, 3), ...p.slice(6), ...p.slice(3, 6)], 3))
    cloth.computeVertexNormals()
    this.flat(this.plain(this.add(cloth, color, x, y + h, z)))
  }

  /** Cable with small lamps from one point to another */
  lights(x1: number, z1: number, x2: number, z2: number, y: number, n = 5): void {
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n
      const sag = Math.sin(t * Math.PI) * 0.16
      const x = x1 + (x2 - x1) * t
      const z = z1 + (z2 - z1) * t
      this.light(this.ball(C.glow, 0.06, x, y - sag - 0.12, z, 1))
      const wire = this.plain(this.box(C.darkWood, Math.hypot(x2 - x1, z2 - z1) / n + 0.02, 0.02, 0.02, x, y - sag, z))
      wire.rotation.order = 'YZX'
      wire.rotation.y = -Math.atan2(z2 - z1, x2 - x1)
      wire.rotation.z = -Math.cos(t * Math.PI) * 0.35
    }
  }

  coin(r: number, x: number, y: number, z: number): void {
    const rim = this.tube(C.gold, r, r, 0.12, x, 0, z, 20)
    rim.rotation.x = Math.PI / 2
    rim.position.y = y + r
    for (const [color, size, depth] of [[0xd9951a, 0.8, 0.135], [0xffd65c, 0.72, 0.15]] as const) {
      const face = this.plain(this.tube(color, r * size, r * size, depth, x, 0, z, 20))
      face.rotation.x = Math.PI / 2
      face.position.y = y + r
    }
    const mark = this.plain(this.box(0xd9951a, r * 0.42, r * 0.42, 0.17, x, 0, z))
    mark.position.y = y + r
    mark.rotation.z = Math.PI / 4
  }

  // ---- Round and free shapes ----

  /** Profile points [radius, y] turned around, then stretched along x and z */
  lathe(color: number, profile: readonly (readonly [number, number])[], sx = 1, sz = 1, sides = 28, y = 0): THREE.Mesh {
    const mesh = this.add(new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(p[0], p[1])), sides), color, 0, y, 0)
    mesh.scale.set(sx, 1, sz)
    return mesh
  }

  /** Flat plate with two round ends, along x */
  pill(color: number, w: number, d: number, h: number, y: number): THREE.Mesh {
    const r = d / 2
    const shape = new THREE.Shape()
    shape.absarc(w / 2 - r, 0, r, -Math.PI / 2, Math.PI / 2, false)
    shape.absarc(-w / 2 + r, 0, r, Math.PI / 2, Math.PI * 1.5, false)
    const geometry = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false, curveSegments: 10 })
    geometry.rotateX(-Math.PI / 2)
    return this.flat(this.plain(this.add(geometry, color, 0, y, 0)))
  }

  /** Boat body with its bow at +x */
  hull(color: number, length: number, w: number, h: number): void {
    const body = (c: number, scale: number, depth: number, y: number) => {
      const l = (length / 2) * scale
      const half = (w / 2) * scale
      const shape = new THREE.Shape()
      shape.moveTo(-l, -half * 0.6)
      shape.quadraticCurveTo(0, -half * 1.5, l, 0)
      shape.quadraticCurveTo(0, half * 1.5, -l, half * 0.6)
      shape.closePath()
      const geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 8 })
      geometry.rotateX(-Math.PI / 2)
      const p = geometry.getAttribute('position')
      for (let i = 0; i < p.count; i++) if (p.getY(i) < depth / 2) p.setXYZ(i, p.getX(i) * 0.75, p.getY(i), p.getZ(i) * 0.6)
      geometry.computeVertexNormals()
      return this.add(geometry, c, 0, y, 0)
    }
    body(color, 1, h, 0)
    this.plain(body(shade(color, 1.25), 1.04, 0.05, h - 0.05))
    this.plain(body(shade(color, 0.6), 0.84, 0.02, h - 0.01))
  }
}

export function shade(color: number, factor: number): number {
  const c = new THREE.Color(color)
  c.setRGB(Math.min(1, c.r * factor), Math.min(1, c.g * factor), Math.min(1, c.b * factor))
  return c.getHex()
}
