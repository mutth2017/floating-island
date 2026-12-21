import { describe, expect, it } from 'vitest'
import { BUILDING_IDS } from '../data/buildings'
import { getGreeting } from './greetings'

const at = (hour: number) => new Date(2026, 11, 21, hour, 30)

describe('greeting', () => {
  it('talks about what was really done today', () => {
    expect(getGreeting(at(10), ['library'], true)).toContain('อ่าน')
    for (const area of BUILDING_IDS.filter(id => id !== 'library')) {
      expect(getGreeting(at(10), [area], true), area).not.toContain('อ่าน')
    }
    expect(getGreeting(at(10), ['stadium', 'garden'], true)).toContain('2 เควสต์')
  })

  it('only suggests reading while the library is the only building', () => {
    for (const hour of [4, 10, 14, 19, 23]) {
      expect(getGreeting(at(hour), [], false)).toContain('อ่าน')
      expect(getGreeting(at(hour), [], true)).not.toContain('อ่าน')
    }
  })

  it('says good morning from the start of the game day', () => {
    expect(getGreeting(at(3), [], true)).toContain('ดึกแล้ว')
    expect(getGreeting(at(4), [], true)).toContain('อรุณสวัสดิ์')
  })
})
