import { describe, it, expect } from 'vitest'
import { features, isPhase2On } from './features'

describe('phase 2 switch', () => {
  it('is on by default', () => {
    expect(features.phase2).toBe(true)
    expect(isPhase2On('')).toBe(true)
    expect(isPhase2On('?phase2=1')).toBe(true)
  })
  it('turns off with ?phase2=0', () => {
    expect(isPhase2On('?a=b&phase2=0')).toBe(false)
  })
})
