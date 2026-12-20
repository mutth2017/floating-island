import * as THREE from 'three'

const mat = (color: number, emissive = 0) =>
  new THREE.MeshStandardMaterial({ color, emissive, flatShading: true })

function mesh(geo: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number): THREE.Mesh {
  const m = new THREE.Mesh(geo, material)
  m.position.set(x, y, z)
  return m
}

function bench(): THREE.Group {
  const g = new THREE.Group()
  const wood = mat(0xb5733c)
  const leg = mat(0x5a4636)
  g.add(
    mesh(new THREE.BoxGeometry(1.2, 0.1, 0.42), wood, 0, 0.36, 0),
    mesh(new THREE.BoxGeometry(1.2, 0.34, 0.08), wood, 0, 0.66, -0.2),
    mesh(new THREE.BoxGeometry(0.1, 0.36, 0.38), leg, -0.46, 0.18, 0),
    mesh(new THREE.BoxGeometry(0.1, 0.36, 0.38), leg, 0.46, 0.18, 0),
  )
  return g
}

function lamp(): THREE.Group {
  const g = new THREE.Group()
  const iron = mat(0x3f4652)
  g.add(
    mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.14, 6), iron, 0, 0.07, 0),
    mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.6, 6), iron, 0, 0.9, 0),
    mesh(new THREE.SphereGeometry(0.2, 8, 6), mat(0xffe08a, 0xd9a520), 0, 1.82, 0),
    mesh(new THREE.ConeGeometry(0.26, 0.18, 6), iron, 0, 2.06, 0),
  )
  return g
}

function flowerTree(): THREE.Group {
  const g = new THREE.Group()
  const pink = mat(0xf7a8c4)
  const light = mat(0xfcd3e1)
  g.add(
    mesh(new THREE.CylinderGeometry(0.12, 0.18, 1.1, 6), mat(0x7a5230), 0, 0.55, 0),
    mesh(new THREE.IcosahedronGeometry(0.62, 0), pink, 0, 1.45, 0),
    mesh(new THREE.IcosahedronGeometry(0.42, 0), light, 0.42, 1.2, 0.18),
    mesh(new THREE.IcosahedronGeometry(0.4, 0), light, -0.38, 1.28, -0.12),
  )
  return g
}

/** Placed outside the cat's path. `angle` is measured around the island centre. */
const DECORATIONS: Record<string, { build: () => THREE.Group; angle: number }> = {
  bench: { build: bench, angle: 0.9 },
  lamp: { build: lamp, angle: 2.2 },
  flower_tree: { build: flowerTree, angle: 3.9 },
}
const RADIUS = 4.1

export function createDecoration(itemId: string): THREE.Group | null {
  const def = DECORATIONS[itemId]
  if (!def) return null
  const g = def.build()
  g.position.set(Math.sin(def.angle) * RADIUS, 0.3, Math.cos(def.angle) * RADIUS)
  g.rotation.y = def.angle // front faces outwards
  return g
}
