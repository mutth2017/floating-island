export const SUMMARY_LINES = 3

/** A summary needs 3 non-blank lines. Length is never judged. */
export function isSummaryComplete(lines: readonly string[]): boolean {
  return lines.filter(line => line.trim() !== '').length >= SUMMARY_LINES
}

export type BookFailReason = 'title_missing' | 'pages_invalid' | 'last_page_invalid'

export function validateBook(input: {
  title: string
  totalPages: number
  lastReadPage: number
}): BookFailReason | null {
  if (input.title.trim() === '') return 'title_missing'
  if (!Number.isInteger(input.totalPages) || input.totalPages < 1) return 'pages_invalid'
  if (
    !Number.isInteger(input.lastReadPage) ||
    input.lastReadPage < 0 ||
    input.lastReadPage > input.totalPages
  ) return 'last_page_invalid'
  return null
}
