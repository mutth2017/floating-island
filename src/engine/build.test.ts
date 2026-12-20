import { describe, it, expect } from 'vitest'
import { quoteBuild } from './build'

describe('quoteBuild', () => {
  it('gives 3 free buildings, then asks 250', () => {
    expect([1, 2, 3, 4].map(freeUsed => quoteBuild({ alreadyBuilt: false, freeUsed, walletBalance: 250 }).price))
      .toEqual([0, 0, 250, 250])
    expect(quoteBuild({ alreadyBuilt: false, freeUsed: 1, walletBalance: 0 })).toEqual({ price: 0, freeLeft: 2, coinsMissing: 0, canBuild: true })
  })
  it('needs all the coins, and never builds twice', () => {
    expect(quoteBuild({ alreadyBuilt: false, freeUsed: 3, walletBalance: 249 })).toMatchObject({ canBuild: false, coinsMissing: 1 })
    expect(quoteBuild({ alreadyBuilt: true, freeUsed: 1, walletBalance: 999 }).canBuild).toBe(false)
  })
})
