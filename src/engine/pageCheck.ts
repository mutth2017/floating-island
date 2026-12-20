import type { QuestSize } from './types'

/** Minimum pages (inclusive range: endPage - startPage + 1) per quest size */
const PAGES_REQUIRED: Record<QuestSize, number> = {
  tiny: 2,
  small: 10,
  mid: 20,
  big: 30,
}

export interface PageCheckInput {
  startPage: number
  endPage: number
  /** endPage of the last completed quest for this book; 0 if first read */
  lastReadPage: number
  bookTotalPages: number
  questSize: QuestSize
}

export type PageCheckFailReason = 'invalid_number' | 'page_backward' | 'insufficient_pages' | 'exceeds_book'

export interface PageCheckResult {
  valid: boolean
  reason?: PageCheckFailReason
}

/**
 * Validates page evidence for a library quest.
 * Pages read = endPage − startPage + 1 (inclusive).
 * startPage must be ≥ lastReadPage (kinder: allows re-reading same page — see DECISIONS.md).
 */
export function validatePageEvidence(input: PageCheckInput): PageCheckResult {
  if (![input.startPage, input.endPage].every(p => Number.isInteger(p) && p >= 1)) {
    return { valid: false, reason: 'invalid_number' }
  }

  if (input.startPage < input.lastReadPage) {
    return { valid: false, reason: 'page_backward' }
  }

  const pagesRead = input.endPage - input.startPage + 1
  if (pagesRead < PAGES_REQUIRED[input.questSize]) {
    return { valid: false, reason: 'insufficient_pages' }
  }

  if (input.endPage > input.bookTotalPages) {
    return { valid: false, reason: 'exceeds_book' }
  }

  return { valid: true }
}
