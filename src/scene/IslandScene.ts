import * as THREE from 'three'
import type { BuildingLevel } from '../engine/types'
import { createIsland } from './createIsland'
import { createLibrary } from './createLibrary'
import { createCat } from './createCat'

export class IslandScene {
  readonly renderer: THREE.WebGLRenderer
  private readonly scene: THREE.Scene
  private readonly camera: THREE.PerspectiveCamera
  private readonly islandGroup: THREE.Group
  private readonly catGroup: THREE.Group
  private libraryGroup: THREE.Group
  private currentLevel: BuildingLevel = 1
  private catT = 0
  private isDragging = false
  private lastPointerX = 0
  private animId = 0

  onLibraryTap?: () => void

  constructor(canvas: HTMLCanvasElement) {
    // Renderer
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.renderer.setSize(430, 932)
    this.renderer.shadowMap.enabled = false

    // Scene
    this.scene = new THREE.Scene()
    this.scene.background = new THREE.Color(0x87c8ea)
    this.scene.fog = new THREE.Fog(0xc5dff5, 18, 50)

    // Camera
    this.camera = new THREE.PerspectiveCamera(45, 430 / 932, 0.1, 100)
    this.camera.position.set(0, 10, 15)
    this.camera.lookAt(0, 1, 0)

    // Lights
    const ambient = new THREE.AmbientLight(0xffffff, 0.7)
    const sun = new THREE.DirectionalLight(0xfff5e0, 1.1)
    sun.position.set(5, 12, 8)
    const fill = new THREE.DirectionalLight(0xd0e8ff, 0.4)
    fill.position.set(-5, 4, -8)
    this.scene.add(ambient, sun, fill)

    // Island group (rotates on drag / auto-rotates)
    this.islandGroup = new THREE.Group()
    this.scene.add(this.islandGroup)

    // Static island geometry
    this.islandGroup.add(createIsland())

    // Library (default level 1)
    this.libraryGroup = createLibrary(1)
    this.libraryGroup.position.y = 0.3
    this.islandGroup.add(this.libraryGroup)

    // Cat
    this.catGroup = createCat()
    this.catGroup.scale.setScalar(0.9)
    this.islandGroup.add(this.catGroup)

    // Pointer events for rotation
    this._bindPointer(canvas)

    // Tap to detect library click
    canvas.addEventListener('pointerup', (e) => this._handleTap(e))

    this._tick()
  }

  setLibraryLevel(level: BuildingLevel): void {
    if (level === this.currentLevel) return
    this.currentLevel = level

    // Dispose old library geometries and materials
    this.libraryGroup.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose()
        if (Array.isArray(obj.material)) {
          obj.material.forEach(m => m.dispose())
        } else {
          obj.material.dispose()
        }
      }
    })
    this.islandGroup.remove(this.libraryGroup)

    this.libraryGroup = createLibrary(level)
    this.libraryGroup.position.y = 0.3
    this.islandGroup.add(this.libraryGroup)
  }

  dispose(): void {
    cancelAnimationFrame(this.animId)
    this.renderer.dispose()
  }

  private _tick(): void {
    this.animId = requestAnimationFrame(() => this._tick())

    // Auto-rotate when not dragging
    if (!this.isDragging) {
      this.islandGroup.rotation.y += 0.003
    }

    // Cat walk on a circle of radius 3.5
    this.catT += 0.016
    const r = 3.5
    const s = 0.35
    this.catGroup.position.x = Math.cos(this.catT * s) * r
    this.catGroup.position.z = Math.sin(this.catT * s) * r
    this.catGroup.position.y = 0.3 + Math.abs(Math.sin(this.catT * 3.5)) * 0.06
    // Face along tangent direction
    this.catGroup.rotation.y = -this.catT * s

    this.renderer.render(this.scene, this.camera)
  }

  private _bindPointer(canvas: HTMLCanvasElement): void {
    canvas.addEventListener('pointerdown', (e) => {
      this.isDragging = true
      this.lastPointerX = e.clientX
    })
    canvas.addEventListener('pointermove', (e) => {
      if (!this.isDragging) return
      const dx = e.clientX - this.lastPointerX
      this.islandGroup.rotation.y += dx * 0.008
      this.lastPointerX = e.clientX
    })
    const stopDrag = () => { this.isDragging = false }
    canvas.addEventListener('pointerup', stopDrag)
    canvas.addEventListener('pointercancel', stopDrag)
  }

  private _handleTap(e: PointerEvent): void {
    if (!this.onLibraryTap) return

    // Normalise coordinates to NDC
    const rect = this.renderer.domElement.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 2 - 1
    const y = -((e.clientY - rect.top) / rect.height) * 2 + 1

    const raycaster = new THREE.Raycaster()
    raycaster.setFromCamera(new THREE.Vector2(x, y), this.camera)

    const hits = raycaster.intersectObjects(this.libraryGroup.children, true)
    if (hits.length > 0) this.onLibraryTap()
  }
}
