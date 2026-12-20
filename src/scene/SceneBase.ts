import * as THREE from 'three'
import type { BuildingLevel } from '../engine/types'
import { Burst } from './particles'

const FOV = 35
const TAP_SLOP_PX = 8
const POP_SECONDS = 0.6
const TILT_PER_PX = 0.006
const LOW_VIEW_DROP = 3.2

/** What the screens may ask of the 3D view. Phase 1 and phase 2 each have their own. */
export interface GameScene {
  onBuildingTap?: (buildingId: string) => void
  setActive(active: boolean): void
  /** Buildings that are missing from `levels` are not built */
  setBuildings(levels: Readonly<Record<string, BuildingLevel>>): void
  setDecorations(itemIds: readonly string[]): void
  /** Animals walking on the island, the companion first */
  setAnimals?(animalIds: readonly string[]): void
  showDecoration(itemId: string): void
  makeCatHappy(): void
  celebrateUpgrade(buildingId?: string): void
}

/** Renderer, lights, camera fit, drag to turn, taps, pop-up effect and confetti. */
export abstract class SceneBase {
  readonly renderer: THREE.WebGLRenderer
  protected readonly scene = new THREE.Scene()
  protected readonly camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 200)
  protected readonly islandGroup = new THREE.Group()
  protected readonly sun = new THREE.DirectionalLight(0xfff5e0, 2.4)
  protected isDragging = false
  protected readonly reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  private readonly resizeObserver: ResizeObserver
  /** Lowest and highest camera angle in radians. Without it, dragging only turns the island. */
  protected readonly tiltRange: readonly [number, number] | null = null
  private elevation: number
  private lastPointerX = 0
  private lastPointerY = 0
  private dragDistance = 0
  private animId = 0
  private lastTime = 0
  private readonly pops = new Map<THREE.Object3D, number>()
  private bursts: Burst[] = []

  /** `viewRadius`: half-width that must always fit on screen. */
  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly viewRadius: number,
    private readonly cameraDirection: THREE.Vector3,
  ) {
    this.elevation = this.startElevation()
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.scene.background = new THREE.Color(0x87c8ea)

    const ambient = new THREE.AmbientLight(0xffffff, 1.5)
    this.sun.position.set(5, 12, 8)
    const fill = new THREE.DirectionalLight(0xd0e8ff, 0.8)
    fill.position.set(-5, 4, -8)
    this.scene.add(ambient, this.sun, fill, this.islandGroup)

    this._bindPointer(canvas)
    this.resizeObserver = new ResizeObserver(() => this._resize())
  }

  /** Call at the end of the subclass constructor, when everything is in place. */
  protected start(): void {
    this.resizeObserver.observe(this.canvas)
    this._resize()
    this.setActive(true)
  }

  protected abstract animate(dt: number): void
  protected abstract handleTap(raycaster: THREE.Raycaster): void

  /** Stops drawing while another screen covers the island, to save battery. */
  setActive(active: boolean): void {
    if (active && this.animId === 0) {
      this.lastTime = performance.now()
      this.animId = requestAnimationFrame(t => this._tick(t))
    } else if (!active && this.animId !== 0) {
      cancelAnimationFrame(this.animId)
      this.animId = 0
    }
  }

  dispose(): void {
    this.setActive(false)
    this.resizeObserver.disconnect()
    this.renderer.dispose()
  }

  protected faceFront(object: THREE.Object3D): void {
    this.islandGroup.rotation.y = -Math.atan2(object.position.x, object.position.z)
  }

  protected pop(object: THREE.Object3D): void {
    if (!this.reducedMotion) this.pops.set(object, 0)
  }

  protected burst(at: THREE.Vector3, count: number, power: number, colors = [0xf97316, 0xfacc15, 0x4ade80, 0x60a5fa, 0xf472b6]): void {
    if (this.reducedMotion) return
    const burst = new Burst(at.clone().setY(at.y + 0.8), colors, count, power)
    this.bursts.push(burst)
    this.islandGroup.add(burst.points)
  }

  protected removeFromIsland(object: THREE.Object3D): void {
    disposeObject(object)
    this.pops.delete(object)
    this.islandGroup.remove(object)
  }

  /** Fits the whole island into whatever size CSS gives the canvas. */
  private _resize(): void {
    const { clientWidth, clientHeight } = this.canvas
    if (clientWidth === 0 || clientHeight === 0) return
    this.renderer.setSize(clientWidth, clientHeight, false)
    this.camera.aspect = clientWidth / clientHeight
    this.aimCamera()
    this.camera.updateProjectionMatrix()
    this.renderer.render(this.scene, this.camera)
  }

  private startElevation(): number {
    return Math.atan2(this.cameraDirection.y, Math.hypot(this.cameraDirection.x, this.cameraDirection.z))
  }

  /** Back to the usual height, so that what happens on the island can be seen. */
  protected resetTilt(): void {
    this.elevation = this.startElevation()
    this.aimCamera()
  }

  protected aimCamera(): void {
    const halfHeight = Math.tan(THREE.MathUtils.degToRad(FOV / 2))
    const distance = this.viewRadius / (halfHeight * Math.min(1, this.camera.aspect))
    const start = this.startElevation()
    const { x, z } = this.cameraDirection
    // Looks further down at low angles, where the rock below the grass comes into view
    const target = -LOW_VIEW_DROP * Math.max(0, start - this.elevation)
    this.camera.position.set(x, 0, z).setLength(Math.cos(this.elevation) * distance)
    this.camera.position.y = Math.sin(this.elevation) * distance + target
    this.camera.lookAt(0, target, 0)
  }

  private _tick(time: number): void {
    this.animId = requestAnimationFrame(t => this._tick(t))
    const dt = Math.min(0.1, Math.max(0, (time - this.lastTime) / 1000))
    this.lastTime = time
    this.animate(dt)

    for (const [object, age] of this.pops) {
      const t = Math.min(1, (age + dt) / POP_SECONDS)
      // Grows past full size, then settles
      object.scale.setScalar(Math.max(0.01, 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2))
      if (t < 1) this.pops.set(object, age + dt)
      else this.pops.delete(object)
    }
    this.bursts = this.bursts.filter(burst => {
      if (burst.update(dt)) return true
      this.islandGroup.remove(burst.points)
      burst.dispose()
      return false
    })

    this.renderer.render(this.scene, this.camera)
  }

  private _bindPointer(canvas: HTMLCanvasElement): void {
    canvas.addEventListener('pointerdown', (e) => {
      this.isDragging = true
      this.lastPointerX = e.clientX
      this.lastPointerY = e.clientY
      this.dragDistance = 0
    })
    canvas.addEventListener('pointermove', (e) => {
      if (!this.isDragging) return
      const dx = e.clientX - this.lastPointerX
      this.dragDistance += Math.abs(dx)
      this.islandGroup.rotation.y += dx * 0.008
      this.lastPointerX = e.clientX
      if (!this.tiltRange) return
      const dy = e.clientY - this.lastPointerY
      this.lastPointerY = e.clientY
      this.dragDistance += Math.abs(dy)
      // Pulling down turns the top of the island towards the player
      this.elevation = THREE.MathUtils.clamp(this.elevation + dy * TILT_PER_PX, ...this.tiltRange)
      this.aimCamera()
    })
    const stopDrag = () => { this.isDragging = false }
    canvas.addEventListener('pointerup', (e) => {
      stopDrag()
      // A drag that ends on a building is a rotation, not a tap
      if (this.dragDistance > TAP_SLOP_PX) return
      const rect = canvas.getBoundingClientRect()
      const x = ((e.clientX - rect.left) / rect.width) * 2 - 1
      const y = -((e.clientY - rect.top) / rect.height) * 2 + 1
      const raycaster = new THREE.Raycaster()
      raycaster.setFromCamera(new THREE.Vector2(x, y), this.camera)
      this.handleTap(raycaster)
    })
    canvas.addEventListener('pointercancel', stopDrag)
    canvas.addEventListener('pointerleave', stopDrag)
  }
}

function disposeObject(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return
    obj.geometry.dispose()
    for (const material of [obj.material].flat()) {
      // The material shared by all baked models stays
      if (material.userData.shared) continue
      if ('map' in material) material.map?.dispose()
      material.dispose()
    }
  })
}
