import type * as THREE from 'three'
import { bake } from './bake'
import { createCat } from './createCat'

export function createAnimal(_animalId: string): THREE.Mesh {
  return bake(createCat())
}
