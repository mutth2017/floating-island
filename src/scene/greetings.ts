import { ECONOMY } from '../config/economy'

/** What the first quest of the day was about, by building */
const DONE: Record<string, string> = {
  library: 'วันนี้อ่านไปแล้วนะ ดีมาก',
  pharmacy: 'วันนี้ทบทวนยาไปแล้วนะ ดีมาก',
  stadium: 'วันนี้ขยับร่างกายแล้วนะ เก่งมาก',
  market: 'วันนี้เรียนรู้ธุรกิจไปแล้วนะ ดีมาก',
  fund: 'วันนี้ดูแลเรื่องเงินแล้วนะ ดีมาก',
  harbor: 'วันนี้ฝึกภาษาไปแล้วนะ ดีมาก',
  garden: 'วันนี้ได้พักใจแล้วนะ ดีมาก',
  village: 'วันนี้ดูแลคนรอบตัวแล้วนะ น่ารักมาก',
}

/** `areasToday`: building of each quest done today. `manyBuildings`: there is more to do than reading. */
export function getGreeting(now: Date, areasToday: readonly string[], manyBuildings: boolean): string {
  if (areasToday.length > 1) return `วันนี้ทำไป ${areasToday.length} เควสต์แล้ว สุดยอดเลย`
  if (areasToday.length > 0) return DONE[areasToday[0]!] ?? 'วันนี้ทำเควสต์แล้วนะ ดีมาก'

  const hour = now.getHours()
  if (hour >= ECONOMY.dayBoundaryHour && hour < 12) {
    return manyBuildings ? 'อรุณสวัสดิ์ครับ วันนี้เริ่มจากเรื่องไหนดี?' : 'อรุณสวัสดิ์ครับ วันนี้อ่านอะไรดี?'
  }
  if (hour >= 12 && hour < 17) {
    return manyBuildings ? 'สวัสดีตอนบ่ายครับ ว่างแล้วลองทำสักเควสต์มั้ย?' : 'สวัสดีตอนบ่ายครับ ว่างแล้วลองอ่านหนังสือมั้ย?'
  }
  if (hour >= 17 && hour < 21) {
    return manyBuildings ? 'สวัสดีตอนเย็นครับ เหลือแรงสำหรับเควสต์เล็กๆ มั้ย?' : 'สวัสดีตอนเย็นครับ นั่งอ่านก่อนนอนดีมากเลย'
  }
  return manyBuildings ? 'ดึกแล้วนะครับ... ทำเควสต์เล็กๆ แล้วพักได้เลย' : 'ดึกแล้วนะครับ... อ่านสักหน้าแล้วพักได้เลย'
}
