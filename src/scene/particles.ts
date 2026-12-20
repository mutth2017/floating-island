import * as THREE from 'three'

const LIFE = 2.2
const GRAVITY = 5

/** A short burst of coloured paper. Call `update` each frame until it returns false, then dispose. */
export class Burst {
  readonly points: THREE.Points
  private readonly velocity: Float32Array
  private age = 0

  constructor(origin: THREE.Vector3, colors: number[], count: number, power: number) {
    const position = new Float32Array(count * 3)
    const color = new Float32Array(count * 3)
    this.velocity = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      origin.toArray(position, i * 3)
      new THREE.Color(colors[i % colors.length]).toArray(color, i * 3)
      const angle = Math.random() * Math.PI * 2
      const out = Math.random() * power * 0.5
      this.velocity.set([Math.cos(angle) * out, power * (0.6 + Math.random() * 0.6), Math.sin(angle) * out], i * 3)
    }
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(position, 3))
    geometry.setAttribute('color', new THREE.BufferAttribute(color, 3))
    this.points = new THREE.Points(geometry, new THREE.PointsMaterial({ size: 0.6, vertexColors: true, transparent: true }))
    this.points.frustumCulled = false
  }

  update(dt: number): boolean {
    this.age += dt
    const position = this.points.geometry.getAttribute('position') as THREE.BufferAttribute
    const array = position.array as Float32Array
    for (let i = 0; i < array.length; i++) {
      if (i % 3 === 1) this.velocity[i]! -= GRAVITY * dt
      array[i]! += this.velocity[i]! * dt
    }
    position.needsUpdate = true
    ;(this.points.material as THREE.PointsMaterial).opacity = Math.max(0, 1 - this.age / LIFE)
    return this.age < LIFE
  }

  dispose(): void {
    this.points.geometry.dispose()
    ;(this.points.material as THREE.Material).dispose()
  }
}
