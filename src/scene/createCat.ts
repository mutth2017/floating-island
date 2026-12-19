import * as THREE from 'three'

export function createCat(): THREE.Group {
  const group = new THREE.Group()

  const orange = new THREE.MeshStandardMaterial({ color: 0xf97316, flatShading: true })
  const dark   = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, flatShading: true })

  // Body
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.4, 0.3), orange)
  body.position.y = 0.2

  // Head
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.35, 0.3), orange)
  head.position.set(0, 0.55, 0.05)

  // Ears (3-sided cone)
  const earGeo = new THREE.ConeGeometry(0.09, 0.14, 3)
  const earL = new THREE.Mesh(earGeo, orange)
  earL.position.set(-0.1, 0.78, 0.05)
  const earR = new THREE.Mesh(earGeo, orange)
  earR.position.set(0.1, 0.78, 0.05)

  // Eyes
  const eyeGeo = new THREE.SphereGeometry(0.05, 6, 4)
  const eyeL = new THREE.Mesh(eyeGeo, dark)
  eyeL.position.set(-0.09, 0.57, 0.16)
  const eyeR = new THREE.Mesh(eyeGeo, dark)
  eyeR.position.set(0.09, 0.57, 0.16)

  // Tail — curves up behind body
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.3, 0.07), orange)
  tail.position.set(0, 0.35, -0.2)
  tail.rotation.x = -0.5

  group.add(body, head, earL, earR, eyeL, eyeR, tail)
  return group
}
