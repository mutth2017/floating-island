import { describe, it, expect } from 'vitest'
import { features, isPhase2On } from './features'

describe('phase 2 switch', () => {
  it('is off by default', () => {
    expect(features.phase2).toBe(false)
    expect(isPhase2On('', {})).toBe(false)
    expect(isPhase2On('?phase2=0', { DEV: true })).toBe(false)
  })
  it('turns on with ?phase2=1, or VITE_PHASE2=1 in dev only', () => {
    expect(isPhase2On('?a=b&phase2=1', {})).toBe(true)
    expect(isPhase2On('', { DEV: true, VITE_PHASE2: '1' })).toBe(true)
    expect(isPhase2On('', { DEV: false, VITE_PHASE2: '1' })).toBe(false)
  })
})
