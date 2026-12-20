import * as THREE from 'three'
import { describe, it, expect } from 'vitest'
import { ANIMALS } from '../data/animals'
import { BUILDINGS } from '../data/buildings'
import { ANIMAL_MODEL_IDS, createAnimal } from './createAnimal'
import { createBuilding } from './createBuilding'
import { createTownIsland } from './createTownIsland'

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
        expect(triangles).toBeLessThan(9000)
        return { triangles, volume: size.x * size.y * size.z }
      })
      const [one, two, three] = sizes.map(s => s.volume)
      expect(two).toBeGreaterThan(one! * 1.15)
      expect(three).toBeGreaterThan(two! * 1.15)
      expect(new Set(sizes.map(s => s.triangles)).size).toBe(3)
    })
  }
})

describe('animal models', () => {
  it('every animal in the collection has its own model, all about the same size', () => {
    expect([...ANIMAL_MODEL_IDS].sort()).toEqual(ANIMALS.map(a => a.id).sort())
    const shapes = ANIMAL_MODEL_IDS.map(id => {
      const mesh = createAnimal(id)
      const size = new THREE.Box3().setFromObject(mesh).getSize(new THREE.Vector3())
      expect(size.y, id).toBeGreaterThan(1.1)
      expect(size.y, id).toBeLessThan(2.1)
      const triangles = (mesh.geometry.index ?? mesh.geometry.getAttribute('position')).count / 3
      expect(triangles, id).toBeLessThan(25000)
      return `${triangles}:${size.toArray().map(n => n.toFixed(2))}`
    })
    expect(new Set(shapes).size).toBe(ANIMALS.length)
  })
})

describe('town island', () => {
  const [top, cliffs, scenery] = createTownIsland(8.2, 3.35).children as THREE.Mesh[]

  it('keeps the rock below the grass', () => {
    expect(new THREE.Box3().setFromObject(cliffs!).max.y).toBeLessThan(0.06)
  })

  it('keeps the walking path free of trees and lamps', () => {
    const p = scenery!.geometry.getAttribute('position')
    for (let i = 0; i < p.count; i++) expect(Math.hypot(p.getX(i), p.getZ(i))).toBeGreaterThan(4)
  })

  it('stays light enough for a phone', () => {
    const triangles = [top, cliffs, scenery].reduce((sum, m) => sum + m!.geometry.getAttribute('position').count / 3, 0)
    expect(triangles).toBeLessThan(40000)
  })
})
