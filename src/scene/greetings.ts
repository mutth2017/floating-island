export function getGreeting(now: Date, questsToday: number): string {
  if (questsToday > 1) return `วันนี้ทำไป ${questsToday} เควสต์แล้ว สุดยอดเลย`
  if (questsToday > 0) return 'วันนี้อ่านไปแล้วนะ ดีมาก'

  const hour = now.getHours()
  if (hour >= 5 && hour < 12) return 'อรุณสวัสดิ์ครับ วันนี้อ่านอะไรดี?'
  if (hour >= 12 && hour < 17) return 'สวัสดีตอนบ่ายครับ ว่างแล้วลองอ่านหนังสือมั้ย?'
  if (hour >= 17 && hour < 21) return 'สวัสดีตอนเย็นครับ นั่งอ่านก่อนนอนดีมากเลย'
  return 'ดึกแล้วนะครับ... อ่านสักหน้าแล้วพักได้เลย'
}
