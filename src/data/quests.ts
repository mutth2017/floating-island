import type { EvidenceField } from '../engine/questEvidence'
import type { QuestSize, EvidenceType } from '../engine/types'

export interface QuestDef {
  id: string
  title: string
  /** Building id */
  area: string
  size: QuestSize
  /** 0 = not a book quest */
  pagesRequired: number
  evidenceType: EvidenceType
  summaryRequired: boolean
  // Phase 2
  fields?: EvidenceField[]
  /** Opened by the English streak. Does not use one of the 3 daily picks. */
  bonus?: boolean
  oncePerDay?: boolean
  /** Can only be picked between these hours, local time */
  hours?: { from: number; to: number }
}

export const QUEST_DEFS: QuestDef[] = [
  {
    id: 'library_tiny',
    title: 'อ่าน 2 หน้า',
    area: 'library',
    size: 'tiny',
    pagesRequired: 2,
    evidenceType: 'number',
    summaryRequired: false,
  },
  {
    id: 'library_small',
    title: 'อ่าน 10 หน้า',
    area: 'library',
    size: 'small',
    pagesRequired: 10,
    evidenceType: 'number',
    summaryRequired: false,
  },
  {
    id: 'library_mid',
    title: 'อ่าน 20 หน้า',
    area: 'library',
    size: 'mid',
    pagesRequired: 20,
    evidenceType: 'photo',
    summaryRequired: false,
  },
  {
    id: 'library_big',
    title: 'อ่าน 30 หน้า และสรุป 3 บรรทัด',
    area: 'library',
    size: 'big',
    pagesRequired: 30,
    evidenceType: 'quiz',
    summaryRequired: true,
  },
]

// --- Phase 2 (draft table in SPEC-เฟส2.md). Change quests here, never in the engine. ---

const honor = (label = 'ทำแล้วจริงๆ'): EvidenceField => ({ kind: 'honor', label })
const lines = (count: number, label: string): EvidenceField => ({ kind: 'lines', count, label })

const quest = (
  area: string, size: QuestSize, title: string, evidenceType: EvidenceType, fields: EvidenceField[],
  extra: Partial<QuestDef> = {},
): QuestDef => ({ id: `${area}_${size}`, title, area, size, pagesRequired: 0, evidenceType, summaryRequired: false, fields, ...extra })

export const PHASE2_QUESTS: QuestDef[] = [
  quest('pharmacy', 'tiny', 'อ่านการ์ดยา 1 ตัว', 'honor', [honor('อ่านการ์ดแล้ว')]),
  quest('pharmacy', 'small', 'สร้างการ์ดยาใหม่ 1 ใบ', 'text', [{ kind: 'drugCard' }]),
  quest('pharmacy', 'mid', 'ควิซ 5 ข้อจากการ์ดของตัวเอง', 'quiz', [{ kind: 'drugQuiz', questions: 5, passRate: 0.6 }]),
  quest('pharmacy', 'big', 'ควิซ 10 ข้อ และเทียบยา 2 ตัว', 'quiz', [
    { kind: 'drugQuiz', questions: 10, passRate: 0.7 }, lines(3, 'เทียบยา 2 ตัว 3 บรรทัด'),
  ]),

  quest('stadium', 'tiny', 'ยืดเหยียด 5 นาที', 'honor', [honor()]),
  quest('stadium', 'small', 'เดิน 3,000 ก้าว', 'number', [{ kind: 'number', label: 'จำนวนก้าว', unit: 'ก้าว', min: 3000 }]),
  quest('stadium', 'mid', 'เดินหรือวิ่ง 30 นาที หรือ 6,000 ก้าว', 'photo', [
    { kind: 'choice', options: [
      { label: 'นาที', field: { kind: 'number', label: 'กี่นาที', unit: 'นาที', min: 30 } },
      { label: 'ก้าว', field: { kind: 'number', label: 'กี่ก้าว', unit: 'ก้าว', min: 6000 } },
    ] },
    { kind: 'photo', label: 'รูปหน้าจอหรือนาฬิกา' },
  ]),
  quest('stadium', 'big', 'ออกกำลังกาย 45 นาทีขึ้นไป', 'photo', [{ kind: 'photo', label: 'รูปตอนออกกำลัง' }]),

  quest('market', 'tiny', 'อ่านบทความธุรกิจ 1 อัน', 'link', [{ kind: 'link', label: 'ลิงก์บทความ' }]),
  quest('market', 'small', 'อ่านหนังสือธุรกิจ 10 หน้า', 'number', [], { pagesRequired: 10 }),
  quest('market', 'mid', 'อ่าน 20 หน้า และ 1 ไอเดียที่จะลองใช้', 'number', [lines(1, 'ไอเดียที่จะลองใช้')], { pagesRequired: 20 }),
  quest('market', 'big', 'อ่าน 30 หน้า และสรุป 3 บรรทัด', 'quiz', [], { pagesRequired: 30, summaryRequired: true }),

  // Coins come from learning and keeping notes only, never from profit or trading (locked).
  quest('fund', 'tiny', 'จดรายจ่ายวันนี้', 'honor', [honor('จดแล้ว')]),
  quest('fund', 'small', 'ทบทวนรายรับรายจ่ายสัปดาห์', 'honor', [honor('ทบทวนแล้ว')]),
  quest('fund', 'mid', 'เรียนการเงิน 1 บท และจด 3 ข้อ', 'text', [lines(3, 'สิ่งที่จดได้ 3 ข้อ')]),
  quest('fund', 'big', 'เรียน 45 นาที และสรุปหลักการ', 'text', [lines(3, 'หลักการ 3 บรรทัด')]),

  quest('harbor', 'tiny', 'ทบทวนศัพท์ 5 คำ', 'honor', [honor('ทบทวนแล้ว')]),
  quest('harbor', 'small', 'ฟังหรือดูคลิป 10 นาที', 'honor', [honor('ฟังแล้ว')]),
  quest('harbor', 'mid', 'เรียน 20 นาที และศัพท์ใหม่ 5 คำ', 'text', [lines(5, 'ศัพท์ใหม่ 5 คำ')]),
  quest('harbor', 'big', 'เรียน 40 นาที หรือเขียน/พูด 5 ประโยค', 'text', [
    { kind: 'choice', options: [
      { label: 'เรียน 40 นาที', field: { kind: 'number', label: 'กี่นาที', unit: 'นาที', min: 40 } },
      { label: '5 ประโยค', field: lines(5, 'ประโยคที่เขียนหรือพูด') },
    ] },
  ]),
  quest('harbor', 'small', 'เควสต์เสริม: เล่าวันนี้เป็นอังกฤษ 3 ประโยค', 'text', [lines(3, '3 ประโยคของวันนี้')],
    { id: 'harbor_bonus', bonus: true, oncePerDay: true }),

  quest('garden', 'tiny', 'หายใจหรือสมาธิ 3 นาที', 'honor', [honor()]),
  quest('garden', 'small', 'บันทึกความรู้สึก 3 บรรทัด', 'text', [lines(3, 'วันนี้รู้สึกอย่างไร')]),
  quest('garden', 'mid', 'สมาธิ 15 นาที', 'honor', [honor()]),
  quest('garden', 'big', 'เมื่อคืนเข้านอนตามเวลาที่ตั้งไว้', 'honor', [honor('เข้านอนตรงเวลา')],
    { oncePerDay: true, hours: { from: 4, to: 12 } }),

  quest('village', 'tiny', 'ส่งข้อความหาคนที่ห่วง', 'honor', [honor('ส่งแล้ว')]),
  quest('village', 'small', 'โทรหรือคุยกับครอบครัว 10 นาที', 'honor', [honor('คุยแล้ว')]),
  quest('village', 'mid', 'ช่วยงานหรือทำอะไรดีๆ ให้คนอื่น', 'honor', [honor()]),
  quest('village', 'big', 'ใช้เวลากับครอบครัวหรือเพื่อน 1 ชั่วโมง', 'honor', [honor()]),
]

export const ALL_QUESTS: QuestDef[] = [...QUEST_DEFS, ...PHASE2_QUESTS]
