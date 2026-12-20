import type { Rank } from '../engine/eggs'

export type AnimalRank = Rank

export interface AnimalDef {
  id: string
  name: string
  rank: AnimalRank
}

export const STARTER_ANIMAL_ID = 'orange_cat'

export const ANIMALS: AnimalDef[] = [
  { id: 'orange_cat',     name: 'แมวส้ม',            rank: 'D' },
  { id: 'fat_hamster',    name: 'แฮมสเตอร์อ้วน',      rank: 'D' },
  { id: 'shiba_puppy',    name: 'ลูกหมาชิบะ',         rank: 'C' },
  { id: 'ridgeback_puppy', name: 'ลูกหมาไทยหลังอาน',  rank: 'C' },
  { id: 'pastel_rabbit',  name: 'กระต่ายสีพาสเทล',    rank: 'B' },
  { id: 'grey_wolf',      name: 'หมาป่าสีเทา',        rank: 'B' },
  { id: 'white_tiger',    name: 'เสือขาว',            rank: 'A' },
  { id: 'star_cat',       name: 'แมววิเศษลายดาว',     rank: 'A' },
  { id: 'emerald_dragon', name: 'ลูกมังกรมรกต',       rank: 'S' },
  { id: 'baby_phoenix',   name: 'ลูกนกฟีนิกซ์',       rank: 'S' },
]
