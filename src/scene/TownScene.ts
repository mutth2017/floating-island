import * as THREE from 'three'
import { BUILDINGS } from '../data/buildings'
import type { BuildingLevel } from '../engine/types'
import { bake } from './bake'
import { createAnimal } from './createAnimal'
import { createBuilding } from './createBuilding'
import { createDecoration } from './createDecoration'
import { createPlot } from './createPlot'
import { createClouds, createSkyTexture } from './createSky'
import { createTownIsland, createWaterfalls } from './createTownIsland'
import { SceneBase, type GameScene } from './SceneBase'

const GROUND_Y = 0.3
const ISLAND_RADIUS = 8.2
const RING_RADIUS = 5.6
const RING_SLOTS = 7
/** Between the centre building and the ring */
const PATH_RADIUS = 3.35
const WALK_SPEED = 0.16
const HAPPY_SECONDS = 2.4
const ANIMAL_SCALE = 1.25
const CAMERA_DIRECTION = new THREE.Vector3(0, 12, 10)

/** Slot 0 is the centre. Slots 1 to 7 go round from the front left, so no plot stands right in front of the centre. */
export function slotPosition(slot: number): THREE.Vector3 {
  if (slot === 0) return new THREE.Vector3(0, GROUND_Y, 0)
  const angle = ((slot - 0.5) / RING_SLOTS) * Math.PI * 2
  return new THREE.Vector3(-Math.sin(angle) * RING_RADIUS, GROUND_Y, Math.cos(angle) * RING_RADIUS)
}

/** Angles near the front edge, where nothing behind is covered */
const DECORATION_ANGLES: Record<string, number> = { bench: 0, lamp: -0.75, flower_tree: 0.75 }
const DECORATION_RADIUS = 7.3

interface Plot {
  level: BuildingLevel | 0
  object: THREE.Object3D
  hit: THREE.Mesh
}

interface Walker {
  object: THREE.Mesh
  /** Place in the line of walking animals, 0 to 1 of the circle */
  offset: number
  happyLeft: number
}

/** The phase 2 island: eight plots, decorations and the animals. */
export class TownScene extends SceneBase implements GameScene {
  onBuildingTap?: (buildingId: string) => void

  protected override readonly tiltRange = [THREE.MathUtils.degToRad(-18), THREE.MathUtils.degToRad(82)] as const
  private readonly plots = new Map<string, Plot>()
  private readonly decorations = new Map<string, THREE.Object3D>()
  private readonly walkers = new Map<string, Walker>()
  private readonly waterfalls = createWaterfalls(ISLAND_RADIUS)
  private readonly clouds = createClouds()
  private readonly land = createTownIsland(ISLAND_RADIUS, PATH_RADIUS)
  private time = 0

  constructor(canvas: HTMLCanvasElement) {
    super(canvas, ISLAND_RADIUS + 0.45, CAMERA_DIRECTION)
    this.setUpShadows()
    this.land.position.y = this.waterfalls.object.position.y = GROUND_Y
    this.islandGroup.add(this.land, this.waterfalls.object)
    this.scene.background = createSkyTexture()
    this.scene.add(this.clouds.object)
    const hitGeometry = new THREE.BoxGeometry(3.5, 2.2, 3)
    for (const b of BUILDINGS) {
      const hit = new THREE.Mesh(hitGeometry)
      hit.visible = false // still found by the raycaster
      hit.position.copy(slotPosition(b.slot)).y += 1.1
      hit.userData.buildingId = b.id
      const object = this.place(createPlot(b.name), b.slot)
      this.plots.set(b.id, { level: 0, object, hit })
      this.islandGroup.add(hit)
    }
    this.start()
  }

  setBuildings(levels: Readonly<Record<string, BuildingLevel>>): void {
    for (const b of BUILDINGS) {
      const plot = this.plots.get(b.id)!
      const level = levels[b.id] as BuildingLevel | undefined
      if ((level ?? 0) === plot.level) continue
      this.removeFromIsland(plot.object)
      plot.level = level ?? 0
      plot.object = this.place(level ? createBuilding(b.id, level) : createPlot(b.name), b.slot)
    }
  }

  setDecorations(itemIds: readonly string[]): void {
    for (const [id, object] of this.decorations) {
      if (itemIds.includes(id)) continue
      this.removeFromIsland(object)
      this.decorations.delete(id)
    }
    for (const id of itemIds) {
      const angle = DECORATION_ANGLES[id]
      const model = angle === undefined || this.decorations.has(id) ? null : createDecoration(id)
      if (!model) continue
      model.position.set(0, 0, 0)
      model.rotation.y = 0
      const object = bake(model)
      object.castShadow = true
      object.position.set(Math.sin(angle!) * DECORATION_RADIUS, GROUND_Y, Math.cos(angle!) * DECORATION_RADIUS)
      this.decorations.set(id, object)
      this.islandGroup.add(object)
    }
  }

  setAnimals(animalIds: readonly string[]): void {
    for (const [id, walker] of this.walkers) {
      if (animalIds.includes(id)) continue
      this.removeFromIsland(walker.object)
      this.walkers.delete(id)
    }
    animalIds.forEach((id, i) => {
      const offset = i / animalIds.length
      const old = this.walkers.get(id)
      if (old) {
        old.offset = offset
        return
      }
      const object = createAnimal(id)
      object.castShadow = true
      object.scale.setScalar(ANIMAL_SCALE)
      this.walkers.set(id, { object, offset, happyLeft: 0 })
      this.islandGroup.add(object)
    })
  }

  showDecoration(itemId: string): void {
    const object = this.decorations.get(itemId)
    if (!object) return
    this.resetTilt()
    this.faceFront(object)
    this.pop(object)
    this.burst(object.position, 24, 3)
  }

  /** The cat, or the first animal when the cat is resting, jumps after a treat. */
  makeCatHappy(): void {
    const walker = this.walkers.get('orange_cat') ?? [...this.walkers.values()][0]
    if (!walker) return
    this.resetTilt()
    this.faceFront(walker.object)
    walker.happyLeft = HAPPY_SECONDS
    this.burst(walker.object.position, 16, 2.6, [0xf472b6, 0xfb7185, 0xfda4af])
  }

  celebrateUpgrade(buildingId = 'library'): void {
    const plot = this.plots.get(buildingId)
    if (!plot) return
    this.resetTilt()
    this.islandGroup.rotation.y = 0
    this.pop(plot.object)
    this.burst(plot.object.position.clone().setY(1.6), 120, 6)
  }

  protected animate(dt: number): void {
    // Reduced motion keeps animals, water and clouds still.
    if (!this.reducedMotion) {
      this.time += dt
      this.waterfalls.flow(dt)
      this.clouds.drift(this.time)
    }
    for (const walker of this.walkers.values()) {
      const { object } = walker
      if (walker.happyLeft > 0) {
        walker.happyLeft -= dt
        object.position.y = GROUND_Y + Math.abs(Math.sin((HAPPY_SECONDS - walker.happyLeft) * 6)) * 0.8
        object.rotation.y += dt * 7
        continue
      }
      const angle = this.time * WALK_SPEED + walker.offset * Math.PI * 2
      object.position.set(
        Math.cos(angle) * PATH_RADIUS,
        GROUND_Y + Math.abs(Math.sin(this.time * 4 + walker.offset * 9)) * 0.08,
        Math.sin(angle) * PATH_RADIUS,
      )
      object.rotation.y = -angle
    }
  }

  protected override aimCamera(): void {
    super.aimCamera()
    this.clouds.follow(this.camera)
  }

  protected handleTap(raycaster: THREE.Raycaster): void {
    // The land is in the list so that a tap on the rock does not reach a building behind it
    const hit = raycaster.intersectObjects([this.land, ...[...this.plots.values()].map(p => p.hit)])[0]
    const buildingId = hit?.object.userData.buildingId as string | undefined
    if (buildingId) this.onBuildingTap?.(buildingId)
  }

  /** Sun from the upper left. Only this scene has shadows; the phase 1 island stays as it was. */
  private setUpShadows(): void {
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
    this.sun.position.set(-8, 13, 7)
    this.sun.castShadow = true
    this.sun.shadow.mapSize.set(2048, 2048)
    this.sun.shadow.normalBias = 0.03
    const view = this.sun.shadow.camera
    const reach = ISLAND_RADIUS + 0.5
    Object.assign(view, { left: -reach, right: reach, top: reach, bottom: -reach, near: 3, far: 32 })
    view.updateProjectionMatrix()
  }

  private place<T extends THREE.Object3D>(object: T, slot: number): T {
    object.position.copy(slotPosition(slot))
    // Ring buildings look a little towards the middle, so a side wall shows as well
    object.rotation.y = -Math.sign(Math.round(object.position.x)) * 0.35
    this.islandGroup.add(object)
    return object
  }
}
