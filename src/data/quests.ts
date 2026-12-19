import type { QuestSize, EvidenceType } from '../engine/types'

export interface QuestDef {
  id: string
  title: string
  area: 'library'
  size: QuestSize
  pagesRequired: number
  evidenceType: EvidenceType
  summaryRequired: boolean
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
