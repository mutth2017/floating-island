import * as THREE from 'three'
import type { BuildingLevel } from '../engine/types'
import { createBuilding } from './createBuilding'

export interface PictureJob {
  key: string
  create(): THREE.Object3D
  /** Places the camera for this model */
  aim(camera: THREE.PerspectiveCamera, model: THREE.Object3D): void
}

/** Draws still pictures of models, one after the other. Returns what it could draw. */
export function drawPictures(jobs: readonly PictureJob[], size: number): Map<string, string> {
  const result = new Map<string, string>()
  let renderer: THREE.WebGLRenderer
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
  } catch (e) {
    console.error(e) // the screens work without pictures
    return result
  }
  renderer.setSize(size, size, false)
  const scene = new THREE.Scene()
  const sun = new THREE.DirectionalLight(0xfff5e0, 2.4)
  sun.position.set(3, 6, 6)
  scene.add(new THREE.AmbientLight(0xffffff, 1.7), sun)
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 60)
  for (const job of jobs) {
    const model = job.create()
    job.aim(camera, model)
    scene.add(model)
    renderer.render(scene, camera)
    result.set(job.key, renderer.domElement.toDataURL('image/png'))
    scene.remove(model)
    model.traverse(o => { if (o instanceof THREE.Mesh || o instanceof THREE.LineSegments) o.geometry.dispose() })
  }
  // Phones allow only a few WebGL contexts; give this one back.
  renderer.dispose()
  renderer.forceContextLoss()
  return result
}

const BUILDING_SIZE = 360
const buildingCache = new Map<string, string>()

function aimAtBuilding(camera: THREE.PerspectiveCamera, model: THREE.Object3D): void {
  const ball = new THREE.Box3().setFromObject(model).getBoundingSphere(new THREE.Sphere())
  const distance = (ball.radius * 0.96) / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2))
  camera.position.set(0.62, 0.62, 1).setLength(distance).add(ball.center)
  camera.lookAt(ball.center)
}

/** White lines on clear ground, for a building that does not exist yet */
function createBlueprint(buildingId: string): THREE.Object3D {
  const building = createBuilding(buildingId, 1)
  const group = new THREE.Group()
  const solid = new THREE.Mesh(building.geometry, new THREE.MeshBasicMaterial({
    color: 0x3d82bd, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
  }))
  const lines = new THREE.LineSegments(new THREE.EdgesGeometry(building.geometry, 22), new THREE.LineBasicMaterial({ color: 0xe4f3ff }))
  group.add(solid, lines)
  return group
}

/** Pictures of buildings at their level; level 0 gives a blueprint. Each one is drawn once. */
export function buildingPictures(wanted: readonly { id: string; level: BuildingLevel | 0 }[]): (id: string) => string | undefined {
  const missing = wanted.filter(w => !buildingCache.has(`${w.id}:${w.level}`))
  if (missing.length > 0) {
    const drawn = drawPictures(missing.map(({ id, level }) => ({
      key: `${id}:${level}`,
      create: () => (level === 0 ? createBlueprint(id) : createBuilding(id, level)),
      aim: aimAtBuilding,
    })), BUILDING_SIZE)
    for (const [key, src] of drawn) buildingCache.set(key, src)
  }
  return id => buildingCache.get(`${id}:${wanted.find(w => w.id === id)?.level}`)
}
