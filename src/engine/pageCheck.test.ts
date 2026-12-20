import { describe, it, expect } from 'vitest'
import { validatePageEvidence } from './pageCheck'

// Pages read = endPage - startPage + 1 (inclusive range, see DECISIONS.md)

describe('validatePageEvidence', () => {
  it('valid mid: หน้า 45–65 (21 หน้า ≥ 20)', () => {
    expect(validatePageEvidence({ startPage: 45, endPage: 65, lastReadPage: 0, bookTotalPages: 300, questSize: 'mid' }).valid).toBe(true)
  })

  it('valid mid minimum: 64–45+1=20 ≥ 20', () => {
    expect(validatePageEvidence({ startPage: 45, endPage: 64, lastReadPage: 0, bookTotalPages: 300, questSize: 'mid' }).valid).toBe(true)
  })

  it('invalid mid: หน้าไม่ถึง 20 (45–63 = 19 หน้า)', () => {
    const r = validatePageEvidence({ startPage: 45, endPage: 63, lastReadPage: 0, bookTotalPages: 300, questSize: 'mid' })
    expect(r.valid).toBe(false)
    expect(r.reason).toBe('insufficient_pages')
  })

  it('เลขหน้าย้อนหลัง (startPage < lastReadPage) → ไม่ผ่าน', () => {
    const r = validatePageEvidence({ startPage: 40, endPage: 65, lastReadPage: 65, bookTotalPages: 300, questSize: 'mid' })
    expect(r.valid).toBe(false)
    expect(r.reason).toBe('page_backward')
  })

  it('startPage === lastReadPage → ผ่าน (อ่านซ้ำหน้าเดิมได้ — kinder to player)', () => {
    expect(validatePageEvidence({ startPage: 65, endPage: 86, lastReadPage: 65, bookTotalPages: 300, questSize: 'mid' }).valid).toBe(true)
  })

  it('endPage เกินหน้าทั้งหมดของเล่ม → ไม่ผ่าน', () => {
    const r = validatePageEvidence({ startPage: 290, endPage: 310, lastReadPage: 0, bookTotalPages: 300, questSize: 'mid' })
    expect(r.valid).toBe(false)
    expect(r.reason).toBe('exceeds_book')
  })

  it('valid tiny (2 หน้า minimum: 1–2 = 2 หน้า)', () => {
    expect(validatePageEvidence({ startPage: 1, endPage: 2, lastReadPage: 0, bookTotalPages: 100, questSize: 'tiny' }).valid).toBe(true)
  })

  it('invalid tiny: 1 หน้า', () => {
    const r = validatePageEvidence({ startPage: 1, endPage: 1, lastReadPage: 0, bookTotalPages: 100, questSize: 'tiny' })
    expect(r.valid).toBe(false)
    expect(r.reason).toBe('insufficient_pages')
  })

  it('valid big (30 หน้า: 1–30)', () => {
    expect(validatePageEvidence({ startPage: 1, endPage: 30, lastReadPage: 0, bookTotalPages: 300, questSize: 'big' }).valid).toBe(true)
  })

  it('valid small (10 หน้า: 10–19)', () => {
    expect(validatePageEvidence({ startPage: 10, endPage: 19, lastReadPage: 0, bookTotalPages: 200, questSize: 'small' }).valid).toBe(true)
  })

  it('lastReadPage=0 (first read) → no backward check issue', () => {
    expect(validatePageEvidence({ startPage: 1, endPage: 30, lastReadPage: 0, bookTotalPages: 300, questSize: 'big' }).valid).toBe(true)
  })
})

describe('validatePageEvidence — not a page number', () => {
  it.each([[NaN, 20], [1, NaN], [0, 20], [1.5, 30], [-3, 30]])('rejects %s to %s', (startPage, endPage) => {
    const r = validatePageEvidence({ startPage, endPage, lastReadPage: 0, bookTotalPages: 300, questSize: 'tiny' })
    expect(r).toEqual({ valid: false, reason: 'invalid_number' })
  })
})
