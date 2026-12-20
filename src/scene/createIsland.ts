import * as THREE from 'three'

export function createIsland(): THREE.Group {
  const group = new THREE.Group()

  const flat = (color: number) =>
    new THREE.MeshStandardMaterial({ color, flatShading: true })

  // Grass top
  const grass = new THREE.Mesh(
    new THREE.CylinderGeometry(5, 4.8, 0.6, 8),
    flat(0x68a832),
  )
  grass.position.y = 0

  // Dirt middle
  const dirt = new THREE.Mesh(
    new THREE.CylinderGeometry(4.8, 4.2, 1.2, 8),
    flat(0x9b6b3a),
  )
  dirt.position.y = -0.9

  // Rock layer
  const rock = new THREE.Mesh(
    new THREE.CylinderGeometry(4.2, 3.0, 1.4, 8),
    flat(0x706050),
  )
  rock.position.y = -2.0

  // Pointed stone tip
  const tip = new THREE.Mesh(
    new THREE.ConeGeometry(3.0, 2.0, 7),
    flat(0x504030),
  )
  tip.rotation.x = Math.PI // point down
  tip.position.y = -3.7

  group.add(grass, dirt, rock, tip)
  return group
}
