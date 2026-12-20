import * as THREE from 'three'
import { BUILDINGS } from '../data/buildings'
import type { BuildingLevel } from '../engine/types'
import { bake } from './bake'
import { createAnimal } from './createAnimal'
import { createBuilding } from './createBuilding'
import { createDecoration } from './createDecoration'
import { createPlot } from './createPlot'
import { Kit } from './kit'
import { SceneBase, type GameScene } from './SceneBase'

const GROUND_Y = 0.3
const ISLAND_RADIUS = 8.2
const RING_RADIUS = 5.6
const RING_SLOTS = 7
/** Between the centre building and the ring */
const PATH_RADIUS = 3.35
const WALK_SPEED = 0.16
const HAPPY_SECONDS = 2.4
const ANIMAL_SCALE = 1.1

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

  private readonly plots = new Map<string, Plot>()
  private readonly decorations = new Map<string, THREE.Object3D>()
  private readonly walkers = new Map<string, Walker>()
  private time = 0

  constructor(canvas: HTMLCanvasElement) {
    super(canvas, ISLAND_RADIUS + 0.3, new THREE.Vector3(0, 12, 10))
    this.setUpShadows()
    const ground = createGround()
    ground.receiveShadow = true
    this.islandGroup.add(ground)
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
    this.faceFront(object)
    this.pop(object)
    this.burst(object.position, 24, 3)
  }

  /** The cat, or the first animal when the cat is resting, jumps after a treat. */
  makeCatHappy(): void {
    const walker = this.walkers.get('orange_cat') ?? [...this.walkers.values()][0]
    if (!walker) return
    this.faceFront(walker.object)
    walker.happyLeft = HAPPY_SECONDS
    this.burst(walker.object.position, 16, 2.6, [0xf472b6, 0xfb7185, 0xfda4af])
  }

  celebrateUpgrade(buildingId = 'library'): void {
    const plot = this.plots.get(buildingId)
    if (!plot) return
    this.islandGroup.rotation.y = 0
    this.pop(plot.object)
    this.burst(plot.object.position.clone().setY(1.6), 120, 6)
  }

  protected animate(dt: number): void {
    // Reduced motion keeps the animals still.
    if (!this.reducedMotion) this.time += dt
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

  protected handleTap(raycaster: THREE.Raycaster): void {
    const hit = raycaster.intersectObjects([...this.plots.values()].map(p => p.hit))[0]
    if (hit) this.onBuildingTap?.(hit.object.userData.buildingId as string)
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

function createGround(): THREE.Mesh {
  const k = new Kit()
  const r = ISLAND_RADIUS
  k.tube(0x8dbd4c, r, r * 0.97, 0.6, 0, GROUND_Y - 0.6, 0, 14)
  k.tube(0x9b6b3a, r * 0.97, r * 0.84, 1.4, 0, -1.7, 0, 14)
  k.tube(0x706050, r * 0.84, r * 0.6, 1.9, 0, -3.6, 0, 14)
  k.cone(0x504030, r * 0.6, 2.6, 0, -6.2, 0, 9).rotation.x = Math.PI
  // The path the animals walk on
  const path = new THREE.RingGeometry(PATH_RADIUS - 0.45, PATH_RADIUS + 0.45, 28)
  path.rotateX(-Math.PI / 2)
  k.add(path, 0xe6cf9c, 0, GROUND_Y + 0.02, 0)
  return bake(k.group)
}
