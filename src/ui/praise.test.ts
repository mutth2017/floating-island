import { describe, it, expect } from 'vitest'
import { getPraise } from './praise'
import { parsePage } from './parse'

const praise = (pageBefore: number, pageAfter: number) =>
  getPraise({ title: 'A', totalPages: 100, pagesRead: 10, pageBefore, pageAfter })

describe('getPraise', () => {
  it('names the milestone just crossed', () => {
    expect(praise(40, 50)).toContain('ครึ่งเล่มแล้ว')
    expect(praise(20, 30)).toContain('หนึ่งในสี่')
    expect(praise(70, 80)).toContain('เหลืออีกแค่ 20 หน้า')
    expect(praise(90, 100)).toContain('จบเล่มแล้ว')
    expect(praise(0, 10)).toContain('10 หน้าแรก')
  })
  it('between milestones says how far the next one is', () => {
    expect(praise(30, 40)).toContain('อีก 10 หน้าจะถึงครึ่งเล่ม')
    expect(praise(55, 65)).toContain('อีก 35 หน้าจบเล่ม')
  })
})

describe('parsePage', () => {
  it('accepts Arabic and Thai digits, rejects the rest', () => {
    expect(parsePage(' 45 ')).toBe(45)
    expect(parsePage('๑๒๓')).toBe(123)
    for (const bad of ['', '4.5', '-3', 'abc', '1e3']) expect(parsePage(bad)).toBeNaN()
  })
})
