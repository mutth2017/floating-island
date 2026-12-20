export interface PraiseInput {
  title: string
  totalPages: number
  pageBefore: number
  pageAfter: number
  pagesRead: number
}

/** Specific praise: names the book and the milestone that was just crossed. */
export function getPraise({ title, totalPages, pageBefore, pageAfter, pagesRead }: PraiseInput): string {
  const crossed = (ratio: number) => pageBefore < totalPages * ratio && pageAfter >= totalPages * ratio
  const left = totalPages - pageAfter

  if (crossed(1)) return `อ่าน “${title}” จบเล่มแล้ว เก่งมากเลย!`
  if (crossed(0.75)) return `“${title}” เหลืออีกแค่ ${left} หน้าก็จบเล่มแล้ว`
  if (crossed(0.5)) return `“${title}” เล่มนี้อ่านไปครึ่งเล่มแล้ว!`
  if (crossed(0.25)) return `“${title}” ผ่านหนึ่งในสี่ของเล่มแล้ว ไปได้สวย`
  if (pageBefore === 0) return `เปิดเล่ม “${title}” แล้ว ${pagesRead} หน้าแรกผ่านไปด้วยดี`

  const half = Math.ceil(totalPages * 0.5)
  if (pageAfter < half) return `อ่าน “${title}” เพิ่ม ${pagesRead} หน้า อีก ${half - pageAfter} หน้าจะถึงครึ่งเล่ม`
  return `อ่าน “${title}” เพิ่ม ${pagesRead} หน้า อีก ${left} หน้าจบเล่ม`
}

/** Praise for quests without a book: names what was done and how often so far. `before` excludes this quest. */
export function getQuestPraise(
  quest: { title: string; area: string; game_day: string }, before: readonly { area: string; game_day: string }[],
): string {
  const days = new Set([...before.filter(q => q.area === quest.area).map(q => q.game_day), quest.game_day]).size
  if (days === 1) return `“${quest.title}” ครั้งแรกสำเร็จแล้ว เริ่มต้นได้สวยมาก`
  return `“${quest.title}” เรียบร้อย ด้านนี้ทำมาแล้ว ${days} วัน`
}
