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
  /** What the building is for, in a few words */
  about: string
  /** Extra sections this building needs on the quest screen */
  uses?: 'books' | 'drugCards' | 'language'
}

const def = (id: string, name: string, icon: string, about: string, uses?: BuildingDef['uses']): BuildingDef =>
  ({ id, name, icon, about, uses, area: id, maxLevel: 3, player_id: 'mut', starter: id === 'library' })

export const BUILDINGS: BuildingDef[] = [
  def('library',  'ห้องสมุด',       '📚', 'อ่านหนังสือ', 'books'),
  def('pharmacy', 'ห้องยา',         '💊', 'ทบทวนยาจากการ์ดของตัวเอง', 'drugCards'),
  def('stadium',  'สนามกีฬา',       '🏃', 'ขยับร่างกาย'),
  def('market',   'ตลาด',           '🏪', 'เรียนรู้ธุรกิจ', 'books'),
  def('fund',     'บริษัทกองทุน',    '🏦', 'เรียนการเงินและจดรายจ่าย'),
  def('harbor',   'ท่าเรือ',         '⛵', 'ฝึกภาษาอังกฤษหรือจีน', 'language'),
  def('garden',   'สวน',            '🌿', 'พักใจและนอนให้พอ'),
  def('village',  'บ้านชาวบ้าน',     '🏡', 'ดูแลคนรอบตัว'),
]

export const BUILDING_IDS = BUILDINGS.map(b => b.id)
