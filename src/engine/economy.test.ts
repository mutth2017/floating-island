import { describe, it, expect } from 'vitest'
import { ECONOMY } from '../config/economy'

describe('economy constants', () => {
  it('has correct starting coins', () => {
    expect(ECONOMY.startingCoins).toBe(100)
  })

  it('has correct daily coin cap', () => {
    expect(ECONOMY.dailyCoinCap).toBe(150)
  })
})
