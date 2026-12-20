import * as THREE from 'three'
import { ANIMAL_MODEL_IDS, createAnimal } from './createAnimal'

const SIZE = 256
let pictures: Map<string, string> | null = null

/** Small pictures of every animal, drawn once from the same models that walk on the island. */
export function animalPicture(animalId: string): string | undefined {
  pictures ??= drawAll()
  return pictures.get(animalId)
}

function drawAll(): Map<string, string> {
  const result = new Map<string, string>()
  let renderer: THREE.WebGLRenderer
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
  } catch (e) {
    console.error(e) // the screens show names without pictures
    return result
  }
  renderer.setSize(SIZE, SIZE, false)
  const scene = new THREE.Scene()
  const sun = new THREE.DirectionalLight(0xfff5e0, 2.4)
  sun.position.set(3, 6, 6)
  scene.add(new THREE.AmbientLight(0xffffff, 1.7), sun)
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 20)
  camera.position.set(1.6, 1.8, 4.3)
  camera.lookAt(0, 0.95, 0)
  for (const id of ANIMAL_MODEL_IDS) {
    const animal = createAnimal(id)
    scene.add(animal)
    renderer.render(scene, camera)
    result.set(id, renderer.domElement.toDataURL('image/png'))
    scene.remove(animal)
    animal.traverse(o => { if (o instanceof THREE.Mesh) o.geometry.dispose() })
  }
  // Phones allow only a few WebGL contexts; give this one back.
  renderer.dispose()
  renderer.forceContextLoss()
  return result
}
