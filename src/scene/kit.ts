import * as THREE from 'three'

/** Small set of shapes for low-poly models. `y` is always the bottom of the shape. The front is +z. */
export class Kit {
  readonly group = new THREE.Group()

  add(geometry: THREE.BufferGeometry, color: number, x: number, y: number, z: number): THREE.Mesh {
    const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, flatShading: true }))
    mesh.position.set(x, y, z)
    this.group.add(mesh)
    return mesh
  }

  box(color: number, w: number, h: number, d: number, x = 0, y = 0, z = 0): THREE.Mesh {
    return this.add(new THREE.BoxGeometry(w, h, d), color, x, y + h / 2, z)
  }

  tube(color: number, top: number, bottom: number, h: number, x = 0, y = 0, z = 0, sides = 8): THREE.Mesh {
    return this.add(new THREE.CylinderGeometry(top, bottom, h, sides), color, x, y + h / 2, z)
  }

  cone(color: number, r: number, h: number, x = 0, y = 0, z = 0, sides = 8): THREE.Mesh {
    return this.add(new THREE.ConeGeometry(r, h, sides), color, x, y + h / 2, z)
  }

  ball(color: number, r: number, x = 0, y = 0, z = 0, detail = 0): THREE.Mesh {
    return this.add(new THREE.IcosahedronGeometry(r, detail), color, x, y + r, z)
  }

  /** Four-sided roof over a w x d body */
  pyramid(color: number, w: number, h: number, d: number, x = 0, y = 0, z = 0): THREE.Mesh {
    const geometry = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4)
    geometry.rotateY(Math.PI / 4)
    const mesh = this.add(geometry, color, x, y + h / 2, z)
    mesh.scale.set(w, h, d)
    return mesh
  }

  /** Roof with its ridge along x */
  gable(color: number, w: number, h: number, d: number, x = 0, y = 0, z = 0): THREE.Mesh {
    const shape = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, h)])
    const geometry = new THREE.ExtrudeGeometry(shape, { depth: w, bevelEnabled: false })
    geometry.translate(0, 0, -w / 2)
    geometry.rotateY(Math.PI / 2)
    return this.add(geometry, color, x, y, z)
  }

  tree(color: number, x: number, z: number, size = 1): void {
    this.tube(0x7a5230, 0.08 * size, 0.12 * size, 0.6 * size, x, 0, z, 6)
    this.ball(color, 0.48 * size, x, 0.45 * size, z)
  }
}
