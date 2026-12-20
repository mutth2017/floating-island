import * as THREE from 'three'
import type { BuildingLevel } from '../engine/types'
import { createIsland } from './createIsland'
import { createLibrary } from './createLibrary'
import { createCat } from './createCat'

const FOV = 35
/** Half-width that must always fit on screen, slightly wider than the island. */
const VIEW_RADIUS = 5.3
const GROUND_Y = 0.3
const CAT_PATH_RADIUS = 3.3
const CAT_SPEED = 0.35
const TAP_SLOP_PX = 8

export class IslandScene {
  readonly renderer: THREE.WebGLRenderer
  private readonly scene = new THREE.Scene()
  private readonly camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 200)
  private readonly islandGroup = new THREE.Group()
  private readonly catGroup: THREE.Group
  private readonly resizeObserver: ResizeObserver
  private libraryGroup: THREE.Group
  private currentLevel: BuildingLevel = 1
  private catT = 0
  private isDragging = false
  private lastPointerX = 0
  private dragDistance = 0
  private animId = 0
  private lastTime = 0

  onLibraryTap?: () => void

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.scene.background = new THREE.Color(0x87c8ea)

    // Lights
    const ambient = new THREE.AmbientLight(0xffffff, 1.5)
    const sun = new THREE.DirectionalLight(0xfff5e0, 2.4)
    sun.position.set(5, 12, 8)
    const fill = new THREE.DirectionalLight(0xd0e8ff, 0.8)
    fill.position.set(-5, 4, -8)
    this.scene.add(ambient, sun, fill)

    // Island group (rotates on drag / auto-rotates)
    this.scene.add(this.islandGroup)
    this.islandGroup.add(createIsland())

    this.libraryGroup = createLibrary(1)
    this.libraryGroup.position.y = GROUND_Y
    this.islandGroup.add(this.libraryGroup)

    this.catGroup = createCat()
    this.catGroup.scale.setScalar(0.9)
    this.islandGroup.add(this.catGroup)

    this._bindPointer(canvas)

    this.resizeObserver = new ResizeObserver(() => this._resize())
    this.resizeObserver.observe(canvas)
    this._resize()
    this.setActive(true)
  }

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

  setLibraryLevel(level: BuildingLevel): void {
    if (level === this.currentLevel) return
    this.currentLevel = level
    disposeObject(this.libraryGroup)
    this.islandGroup.remove(this.libraryGroup)
    this.libraryGroup = createLibrary(level)
    this.libraryGroup.position.y = GROUND_Y
    this.islandGroup.add(this.libraryGroup)
  }

  dispose(): void {
    this.setActive(false)
    this.resizeObserver.disconnect()
    this.renderer.dispose()
  }

  /** Fits the whole island into whatever size CSS gives the canvas. */
  private _resize(): void {
    const { clientWidth, clientHeight } = this.renderer.domElement
    if (clientWidth === 0 || clientHeight === 0) return
    this.renderer.setSize(clientWidth, clientHeight, false)
    this.camera.aspect = clientWidth / clientHeight
    const halfHeight = Math.tan(THREE.MathUtils.degToRad(FOV / 2))
    const distance = VIEW_RADIUS / (halfHeight * Math.min(1, this.camera.aspect))
    this.camera.position.set(0, 8, 15).setLength(distance)
    this.camera.lookAt(0, 0, 0)
    this.camera.updateProjectionMatrix()
    this.renderer.render(this.scene, this.camera)
  }

  private _tick(time: number): void {
    this.animId = requestAnimationFrame(t => this._tick(t))
    const dt = Math.min(0.1, Math.max(0, (time - this.lastTime) / 1000))
    this.lastTime = time

    if (!this.isDragging) this.islandGroup.rotation.y += 0.12 * dt

    // Cat walks on a circle, facing along the tangent
    this.catT += dt
    const angle = this.catT * CAT_SPEED
    this.catGroup.position.set(
      Math.cos(angle) * CAT_PATH_RADIUS,
      GROUND_Y + Math.abs(Math.sin(this.catT * 3.5)) * 0.06,
      Math.sin(angle) * CAT_PATH_RADIUS,
    )
    this.catGroup.rotation.y = -angle

    this.renderer.render(this.scene, this.camera)
  }

  private _bindPointer(canvas: HTMLCanvasElement): void {
    canvas.addEventListener('pointerdown', (e) => {
      this.isDragging = true
      this.lastPointerX = e.clientX
      this.dragDistance = 0
    })
    canvas.addEventListener('pointermove', (e) => {
      if (!this.isDragging) return
      const dx = e.clientX - this.lastPointerX
      this.dragDistance += Math.abs(dx)
      this.islandGroup.rotation.y += dx * 0.008
      this.lastPointerX = e.clientX
    })
    const stopDrag = () => { this.isDragging = false }
    canvas.addEventListener('pointerup', (e) => {
      stopDrag()
      this._handleTap(e)
    })
    canvas.addEventListener('pointercancel', stopDrag)
    canvas.addEventListener('pointerleave', stopDrag)
  }

  private _handleTap(e: PointerEvent): void {
    // A drag that ends on the library is a rotation, not a tap
    if (!this.onLibraryTap || this.dragDistance > TAP_SLOP_PX) return

    const rect = this.renderer.domElement.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 2 - 1
    const y = -((e.clientY - rect.top) / rect.height) * 2 + 1

    const raycaster = new THREE.Raycaster()
    raycaster.setFromCamera(new THREE.Vector2(x, y), this.camera)
    if (raycaster.intersectObject(this.libraryGroup, true).length > 0) this.onLibraryTap()
  }
}

function disposeObject(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return
    obj.geometry.dispose()
    for (const material of [obj.material].flat()) material.dispose()
  })
}
