import * as THREE from 'three'
import type { BuildingLevel } from '../engine/types'

function mat(color: number, flat = true) {
  return new THREE.MeshStandardMaterial({ color, flatShading: flat })
}

function makeBox(w: number, h: number, d: number, color: number, x = 0, y = 0, z = 0): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color))
  m.position.set(x, y, z)
  return m
}

function makeRoof(rx: number, ry: number, color: number, x = 0, y = 0, z = 0): THREE.Mesh {
  // 4-sided pyramid roof
  const geo = new THREE.ConeGeometry(rx, ry, 4)
  const m = new THREE.Mesh(geo, mat(color))
  m.rotation.y = Math.PI / 4
  m.position.set(x, y, z)
  return m
}

function buildLevel1(): THREE.Group {
  const g = new THREE.Group()
  // Main body
  g.add(makeBox(2.2, 1.6, 1.8, 0xd4a97a, 0, 0.8, 0))
  // Roof
  g.add(makeRoof(1.85, 1.0, 0xa8502a, 0, 2.1, 0))
  // Door
  g.add(makeBox(0.4, 0.7, 0.05, 0x5c3317, 0, 0.35, 0.93))
  // Windows
  g.add(makeBox(0.35, 0.35, 0.05, 0x9fd5f5, -0.65, 0.9, 0.93))
  g.add(makeBox(0.35, 0.35, 0.05, 0x9fd5f5,  0.65, 0.9, 0.93))
  return g
}

function buildLevel2(): THREE.Group {
  const g = new THREE.Group()
  // Ground floor
  g.add(makeBox(2.6, 1.6, 2.2, 0xd4a97a, 0, 0.8, 0))
  // 2nd floor
  g.add(makeBox(2.2, 1.0, 1.8, 0xc89860, 0, 2.1, 0))
  // Roof (wider)
  g.add(makeRoof(1.85, 1.0, 0xa8502a, 0, 3.1, 0))
  // Door
  g.add(makeBox(0.45, 0.8, 0.05, 0x5c3317, 0, 0.4, 1.12))
  // Steps
  g.add(makeBox(0.9, 0.12, 0.3, 0xb8966e, 0, 0.06, 1.25))
  // Ground floor windows
  g.add(makeBox(0.35, 0.35, 0.05, 0x9fd5f5, -0.75, 0.9, 1.12))
  g.add(makeBox(0.35, 0.35, 0.05, 0x9fd5f5,  0.75, 0.9, 1.12))
  // 2nd floor windows
  g.add(makeBox(0.3, 0.3, 0.05, 0x9fd5f5, -0.55, 2.1, 0.93))
  g.add(makeBox(0.3, 0.3, 0.05, 0x9fd5f5,  0.55, 2.1, 0.93))
  // Sign above door
  g.add(makeBox(0.9, 0.22, 0.05, 0x5c3317, 0, 1.3, 1.12))
  return g
}

function buildLevel3(): THREE.Group {
  const g = new THREE.Group()
  // Main body (grand)
  g.add(makeBox(3.2, 1.8, 2.6, 0xd4a97a, 0, 0.9, 0))
  // 2nd floor
  g.add(makeBox(2.6, 1.2, 2.0, 0xc89860, 0, 2.4, 0))
  // Roof main
  g.add(makeRoof(2.15, 1.2, 0xa8502a, 0, 3.6, 0))
  // Tower — left side
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.4, 2.8, 7), mat(0xc89860))
  tower.position.set(-1.6, 1.4, 0.4)
  g.add(tower)
  // Tower roof
  const towerRoof = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.8, 7), mat(0xa8502a))
  towerRoof.position.set(-1.6, 3.2, 0.4)
  g.add(towerRoof)
  // Pillars at entrance
  const pillarGeo = new THREE.CylinderGeometry(0.12, 0.14, 1.6, 6)
  const pillarMat = mat(0xe8c99a)
  for (const px of [-0.55, 0.55]) {
    const p = new THREE.Mesh(pillarGeo, pillarMat)
    p.position.set(px, 0.8, 1.42)
    g.add(p)
  }
  // Grand door
  g.add(makeBox(0.6, 1.0, 0.05, 0x5c3317, 0, 0.5, 1.33))
  // Grand steps (3 tiers)
  g.add(makeBox(1.6, 0.14, 0.35, 0xb8966e, 0, 0.07, 1.6))
  g.add(makeBox(1.3, 0.14, 0.3,  0xb8966e, 0, 0.21, 1.47))
  g.add(makeBox(1.0, 0.14, 0.25, 0xb8966e, 0, 0.35, 1.37))
  // Large sign
  g.add(makeBox(1.2, 0.28, 0.05, 0x5c3317, 0, 1.65, 1.33))
  // Windows ground
  g.add(makeBox(0.4, 0.4, 0.05, 0x9fd5f5, -1.0, 1.0, 1.33))
  g.add(makeBox(0.4, 0.4, 0.05, 0x9fd5f5,  1.0, 1.0, 1.33))
  // Windows 2nd floor
  g.add(makeBox(0.35, 0.35, 0.05, 0x9fd5f5, -0.65, 2.4, 1.02))
  g.add(makeBox(0.35, 0.35, 0.05, 0x9fd5f5,  0.65, 2.4, 1.02))
  return g
}

export function createLibrary(level: BuildingLevel): THREE.Group {
  if (level === 1) return buildLevel1()
  if (level === 2) return buildLevel2()
  return buildLevel3()
}
