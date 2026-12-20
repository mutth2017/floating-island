import type { Language } from '../storage/db'

export const LANGUAGES: { id: Language; label: string }[] = [
  { id: 'en', label: 'อังกฤษ' },
  { id: 'zh', label: 'จีน' },
]

/** Suggested Chinese topics, from zero. The last entry whose `fromWeek` has been reached is shown. */
export const CHINESE_TOPICS = [
  { fromWeek: 1, title: 'pinyin และ 4 เสียง', tip: 'ฟังแล้วออกเสียงตาม วันละไม่กี่พยางค์ก็พอ' },
  { fromWeek: 3, title: 'ศัพท์ HSK 1 วันละ 5 คำ', tip: 'อ่านออกเสียงพร้อมนึกภาพ ไม่ต้องรีบเขียนตัวจีน' },
  { fromWeek: 7, title: 'ประโยคสั้นและการฟัง', tip: 'เอาศัพท์ที่รู้แล้วมาต่อเป็นประโยค และฟังคลิปช้าๆ' },
] as const
