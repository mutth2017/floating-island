import { ANIMAL_MODEL_IDS, createAnimal } from './createAnimal'
import { drawPictures } from './modelPictures'

const SIZE = 256
let pictures: Map<string, string> | null = null

/** Small pictures of every animal, drawn once from the same models that walk on the island. */
export function animalPicture(animalId: string): string | undefined {
  pictures ??= drawPictures(ANIMAL_MODEL_IDS.map(id => ({
    key: id,
    create: () => createAnimal(id),
    aim(camera) {
      camera.position.set(1.6, 1.8, 4.3)
      camera.lookAt(0, 0.95, 0)
    },
  })), SIZE)
  return pictures.get(animalId)
}
