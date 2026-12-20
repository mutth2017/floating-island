import * as THREE from 'three'
import { describe, it, expect } from 'vitest'
import { BUILDINGS } from '../data/buildings'
import { createBuilding } from './createBuilding'

const LEVELS = [1, 2, 3] as const

describe('town models', () => {
  it('every building has its own slot', () => {
    expect(BUILDINGS.map(b => b.slot).sort()).toEqual([0, 1, 2, 3, 4, 5, 6, 7])
  })

  for (const b of BUILDINGS) {
    it(`${b.id}: three different levels that fit the plot and stay light`, () => {
      const sizes = LEVELS.map(level => {
        const mesh = createBuilding(b.id, level)
        const box = new THREE.Box3().setFromObject(mesh)
        expect(Math.max(-box.min.x, box.max.x), `x at level ${level}`).toBeLessThan(2.35)
        expect(Math.max(-box.min.z, box.max.z), `z at level ${level}`).toBeLessThan(2.35)
        expect(box.min.y).toBeGreaterThan(-0.2)
        const size = box.getSize(new THREE.Vector3())
        const triangles = mesh.geometry.getAttribute('position').count / 3
        expect(triangles).toBeGreaterThan(20)
        expect(triangles).toBeLessThan(2000)
        return { triangles, volume: size.x * size.y * size.z }
      })
      const [one, two, three] = sizes.map(s => s.volume)
      expect(two).toBeGreaterThan(one! * 1.15)
      expect(three).toBeGreaterThan(two! * 1.15)
      expect(new Set(sizes.map(s => s.triangles)).size).toBe(3)
    })
  }
})
