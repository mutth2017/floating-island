import type { BuildingLevel } from '../engine/types'

export interface BuildingDef {
  id: string
  name: string
  /** Quest area. Same as the id for every building so far. */
  area: string
  maxLevel: BuildingLevel
  player_id: string
  /** Given to every new player. The others belong to phase 2 and are built by the player. */
  starter: boolean
  icon: string
  /** Place on the phase 2 island: 0 is the centre, 1 to 7 go round from the front left */
  slot: number
  /** What the building is for, in a few words */
  about: string
  /** Extra sections this building needs on the quest screen */
  uses?: 'books' | 'drugCards' | 'language'
}

const def = (id: string, name: string, icon: string, slot: number, about: string, uses?: BuildingDef['uses']): BuildingDef =>
  ({ id, name, icon, slot, about, uses, area: id, maxLevel: 3, player_id: 'mut', starter: id === 'library' })

export const BUILDINGS: BuildingDef[] = [
  def('library',  'ห้องสมุด',       '📚', 0, 'อ่านหนังสือ', 'books'),
  def('pharmacy', 'ห้องยา',         '💊', 1, 'ทบทวนยาจากการ์ดของตัวเอง', 'drugCards'),
  def('stadium',  'สนามกีฬา',       '🏃', 2, 'ขยับร่างกาย'),
  def('market',   'ตลาด',           '🏪', 7, 'เรียนรู้ธุรกิจ', 'books'),
  def('fund',     'บริษัทกองทุน',    '🏦', 4, 'เรียนการเงินและจดรายจ่าย'),
  def('harbor',   'ท่าเรือ',         '⛵', 6, 'ฝึกภาษาอังกฤษหรือจีน', 'language'),
  def('garden',   'สวน',            '🌿', 3, 'พักใจและนอนให้พอ'),
  def('village',  'บ้านชาวบ้าน',     '🏡', 5, 'ดูแลคนรอบตัว'),
]

export const BUILDING_IDS = BUILDINGS.map(b => b.id)
