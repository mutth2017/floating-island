/** Reads a whole number, accepting Thai digits. Anything else becomes NaN. */
export function parsePage(text: string): number {
  const ascii = text.trim().replace(/[๐-๙]/g, d => String(d.charCodeAt(0) - 0x0e50))
  return /^\d{1,6}$/.test(ascii) ? Number(ascii) : NaN
}
