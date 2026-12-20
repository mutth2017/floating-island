import { it, expect } from 'vitest'
import { shrinkToLimit, MAX_PHOTO_BYTES } from './photo'

const fake = (bytes: (side: number, q: number) => number) =>
  async (side: number, q: number) => ({ size: bytes(side, q) }) as Blob

it('stops at the first version that fits 200 KB', async () => {
  const blob = await shrinkToLimit(fake((side, q) => side * side * q * 0.4))
  expect(blob.size).toBeLessThanOrEqual(MAX_PHOTO_BYTES)
  expect(blob.size).toBeCloseTo(1024 * 1024 * 0.4 * 0.4)
})

it('throws instead of saving an oversized photo', async () => {
  await expect(shrinkToLimit(fake(() => MAX_PHOTO_BYTES + 1))).rejects.toThrow()
})
