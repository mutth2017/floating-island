import { describe, it, expect } from 'vitest'
import { isSummaryComplete, validateBook } from './evidence'

describe('isSummaryComplete', () => {
  it('needs 3 non-blank lines', () => {
    expect(isSummaryComplete(['ก', 'ข', 'ค'])).toBe(true)
    expect(isSummaryComplete(['ก', '   ', 'ค'])).toBe(false)
    expect(isSummaryComplete([])).toBe(false)
  })
})

describe('validateBook', () => {
  const ok = { title: 'Atomic Habits', totalPages: 300, lastReadPage: 0 }
  it('accepts a new or half-read book', () => {
    expect(validateBook(ok)).toBeNull()
    expect(validateBook({ ...ok, lastReadPage: 300 })).toBeNull()
  })
  it('rejects bad input', () => {
    expect(validateBook({ ...ok, title: '  ' })).toBe('title_missing')
    expect(validateBook({ ...ok, totalPages: NaN })).toBe('pages_invalid')
    expect(validateBook({ ...ok, totalPages: 0 })).toBe('pages_invalid')
    expect(validateBook({ ...ok, lastReadPage: 301 })).toBe('last_page_invalid')
  })
})
