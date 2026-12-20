import * as THREE from 'three'
import type { BuildingLevel } from '../engine/types'
import { createCat } from './createCat'
import { createDecoration } from './createDecoration'
import { createIsland } from './createIsland'
import { createLibrary } from './createLibrary'
import { SceneBase, type GameScene } from './SceneBase'

/** Slightly wider than the island */
const VIEW_RADIUS = 5.3
const GROUND_Y = 0.3
const CAT_PATH_RADIUS = 3.3
const CAT_SPEED = 0.35
const CAT_HAPPY_SECONDS = 2.4

/** The phase 1 island: the library, the cat and decorations. */
export class IslandScene extends SceneBase implements GameScene {
  onBuildingTap?: (buildingId: string) => void

  private readonly catGroup: THREE.Group
  private libraryGroup: THREE.Group
  private currentLevel: BuildingLevel = 1
  private catT = 0
  private catHappyLeft = 0
  private readonly decorations = new Map<string, THREE.Group>()

  constructor(canvas: HTMLCanvasElement) {
    super(canvas, VIEW_RADIUS, new THREE.Vector3(0, 8, 15))
    this.islandGroup.add(createIsland())

    this.libraryGroup = createLibrary(1)
    this.libraryGroup.position.y = GROUND_Y
    this.islandGroup.add(this.libraryGroup)

    this.catGroup = createCat()
    this.catGroup.scale.setScalar(0.9)
    this.islandGroup.add(this.catGroup)
    this.start()
  }

  setBuildings(levels: Readonly<Record<string, BuildingLevel>>): void {
    const level = levels.library ?? 1
    if (level === this.currentLevel) return
    this.currentLevel = level
    this.removeFromIsland(this.libraryGroup)
    this.libraryGroup = createLibrary(level)
    this.libraryGroup.position.y = GROUND_Y
    this.islandGroup.add(this.libraryGroup)
  }

  /** Shows exactly these decorations. Items already on the island stay as they are. */
  setDecorations(itemIds: readonly string[]): void {
    for (const [id, group] of this.decorations) {
      if (itemIds.includes(id)) continue
      this.removeFromIsland(group)
      this.decorations.delete(id)
    }
    for (const id of itemIds) {
      if (this.decorations.has(id)) continue
      const group = createDecoration(id)
      if (!group) continue
      this.decorations.set(id, group)
      this.islandGroup.add(group)
    }
  }

  /** Turns a new decoration to the front and makes it pop up. */
  showDecoration(itemId: string): void {
    const group = this.decorations.get(itemId)
    if (!group) return
    this.faceFront(group)
    this.pop(group)
    this.burst(group.position, 24, 3)
  }

  /** The cat jumps and spins after a treat. */
  makeCatHappy(): void {
    this.faceFront(this.catGroup)
    this.catHappyLeft = CAT_HAPPY_SECONDS
    this.burst(this.catGroup.position, 16, 2.6, [0xf472b6, 0xfb7185, 0xfda4af])
  }

  celebrateUpgrade(): void {
    this.islandGroup.rotation.y = 0
    this.pop(this.libraryGroup)
    this.burst(new THREE.Vector3(0, 2.5, 0), 120, 6)
  }

  protected animate(dt: number): void {
    if (!this.isDragging && !this.reducedMotion) this.islandGroup.rotation.y += 0.12 * dt

    if (this.catHappyLeft > 0) {
      // Stands still, jumping and spinning
      this.catHappyLeft -= dt
      const t = CAT_HAPPY_SECONDS - this.catHappyLeft
      this.catGroup.position.y = GROUND_Y + Math.abs(Math.sin(t * 6)) * 0.8
      this.catGroup.rotation.y += dt * 7
    } else {
      // Walks on a circle, facing along the tangent
      this.catT += dt
      const angle = this.catT * CAT_SPEED
      this.catGroup.position.set(
        Math.cos(angle) * CAT_PATH_RADIUS,
        GROUND_Y + Math.abs(Math.sin(this.catT * 3.5)) * 0.06,
        Math.sin(angle) * CAT_PATH_RADIUS,
      )
      this.catGroup.rotation.y = -angle
    }
  }

  protected handleTap(raycaster: THREE.Raycaster): void {
    if (raycaster.intersectObject(this.libraryGroup, true).length > 0) this.onBuildingTap?.('library')
  }
}
