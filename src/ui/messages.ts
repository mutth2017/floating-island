import { GameError, type GameErrorCode } from '../app/game'

const MESSAGES: Record<GameErrorCode, string> = {
  invalid_number: 'ใส่เลขหน้าเป็นตัวเลขให้ครบทั้งสองช่องนะครับ',
  page_backward: 'หน้าเริ่มอยู่ก่อนหน้าที่อ่านถึงครั้งก่อน ลองเช็กเลขหน้าอีกทีนะครับ',
  insufficient_pages: 'จำนวนหน้ายังไม่ถึงของเควสต์นี้ อ่านต่ออีกนิด หรือเลือกเควสต์ที่เล็กลงก็ได้ครับ',
  exceeds_book: 'หน้าจบเกินจำนวนหน้าของเล่มนี้ ลองเช็กอีกทีนะครับ',
  title_missing: 'ใส่ชื่อหนังสือก่อนนะครับ',
  pages_invalid: 'ใส่จำนวนหน้าทั้งหมดเป็นตัวเลขตั้งแต่ 1 ขึ้นไปนะครับ',
  last_page_invalid: 'หน้าที่อ่านถึงต้องเป็นตัวเลข และไม่เกินจำนวนหน้าของเล่มครับ',
  unknown_item: 'ไม่พบรายการนี้ ลองปิดแล้วเปิดแอปใหม่นะครับ',
  picks_full: 'วันนี้เลือกเควสต์ครบแล้ว พรุ่งนี้มาต่อกันนะครับ',
  already_done: 'เควสต์นี้ส่งไปแล้วครับ',
  book_missing: 'เลือกหนังสือก่อนนะครับ',
  photo_missing: 'ถ่ายรูปหน้าหนังสือสักรูปก่อนส่งนะครับ',
  summary_missing: 'เขียนสรุปให้ครบ 3 บรรทัดนะครับ สั้นๆ ก็พอ',
  cannot_buy: 'ยังซื้อชิ้นนี้ไม่ได้ครับ',
  cannot_upgrade: 'เงื่อนไขอัปเกรดยังไม่ครบครับ',
  quiz_unavailable: 'สัปดาห์นี้ทำแบบฝึกไปแล้ว สัปดาห์หน้ามาลองใหม่ได้ครับ',
  setting_invalid: 'ค่านี้ใช้ไม่ได้ครับ',
  box_missing: 'กล่องนี้เปิดไปแล้วครับ',
  honor_missing: 'ติ๊กยืนยันว่าทำแล้วก่อนนะครับ',
  number_missing: 'ใส่ตัวเลขก่อนนะครับ',
  number_low: 'ยังไม่ถึงของเควสต์นี้ ทำต่ออีกนิด หรือเลือกเควสต์ที่เล็กลงก็ได้ครับ',
  lines_missing: 'เขียนให้ครบทุกบรรทัดนะครับ สั้นๆ ก็พอ',
  link_invalid: 'วางลิงก์ของบทความก่อนนะครับ',
  card_incomplete: 'กรอกการ์ดให้ครบทุกช่องนะครับ',
  drug_quiz_failed: 'รอบนี้ยังไม่ผ่าน ลองชุดใหม่ได้เลยครับ',
  not_built: 'สร้างอาคารนี้ก่อนนะครับ',
  bonus_locked: 'ทำเควสต์อังกฤษ 3 วันติดก่อน เควสต์เสริมจะเปิดเองครับ',
  wrong_hour: 'เควสต์นี้ยืนยันได้ตอนเช้า 04:00 ถึง 12:00 ครับ',
  once_per_day: 'เควสต์นี้ทำได้วันละครั้งครับ',
  cards_needed: 'ต้องมีการ์ดยาที่ต่างกันอย่างน้อย 4 ใบก่อนนะครับ',
  egg_missing: 'ไข่ใบนี้ฟักไปแล้วครับ',
  animal_missing: 'ยังไม่มีสัตว์ตัวนี้ครับ',
  cannot_build: 'ยังสร้างหลังนี้ไม่ได้ครับ',
  tiers_invalid: 'จัดให้ครบ ยาก 2 กลาง 3 ง่าย 3 ก่อนนะครับ',
}

export function errorText(error: unknown): string {
  if (error instanceof GameError) return MESSAGES[error.code]
  console.error(error)
  // The error name lets a screenshot from the phone tell us what went wrong.
  const name = error instanceof Error || error instanceof DOMException ? error.name : 'unknown'
  return `บันทึกไม่สำเร็จ ข้อมูลเดิมยังอยู่ครบ ลองปิดเกมแล้วเปิดใหม่นะครับ (${name})`
}
