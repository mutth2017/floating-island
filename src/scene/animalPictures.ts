import { ANIMAL_MODEL_IDS, createAnimal } from './createAnimal'
import { drawPictures } from './modelPictures'

const SIZE = 256
const pictures = new Map<string, string>()

/**
 * Small pictures from the same models that walk on the island. Each is drawn once.
 * `all` draws the missing ones in one go; leave it out when only this animal is needed.
 */
export function animalPicture(animalId: string, all = false): string | undefined {
  if (pictures.has(animalId)) return pictures.get(animalId)
  const missing = all ? ANIMAL_MODEL_IDS.filter(id => !pictures.has(id)) : [animalId]
  const drawn = drawPictures(missing.map(id => ({
    key: id,
    create: () => createAnimal(id),
    aim(camera) {
      camera.position.set(1.6, 1.8, 4.3)
      camera.lookAt(0, 0.95, 0)
    },
  })), SIZE)
  for (const [id, src] of drawn) pictures.set(id, src)
  return pictures.get(animalId)
}
