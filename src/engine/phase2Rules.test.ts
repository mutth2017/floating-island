import { describe, it, expect } from 'vitest'
import { ALL_QUESTS, QUEST_DEFS } from '../data/quests'
import { BUILDING_IDS } from '../data/buildings'
import { makeDrugQuiz, scoreDrugQuiz } from './drugQuiz'
import { isBonusUnlocked, languageStreak, studyWeek } from './language'
import { checkEvidence, isLink, recordEvidence, type EvidenceField } from './questEvidence'
import { seededRng } from './rng'

const card = (n: number) => ({ name: `ยา${n}`, group: `กลุ่ม${n}`, indication: `ใช้${n}`, side_effect: `ผล${n}` })
const cards = [1, 2, 3, 4].map(card)

describe('drug quiz', () => {
  it('needs 4 cards, and 4 are enough for 10 different questions', () => {
    expect(makeDrugQuiz(cards.slice(0, 3), 5, seededRng(1))).toEqual([])
    const quiz = makeDrugQuiz(cards, 10, seededRng(1))
    expect(new Set(quiz.map(q => q.name + q.fact)).size).toBe(10)
  })
  it('every question has one right answer among values from the player cards', () => {
    for (let seed = 0; seed < 50; seed++) {
      const twins = [...cards, { ...card(5), group: 'กลุ่ม1' }]
      for (const q of makeDrugQuiz(twins, 10, seededRng(seed))) {
        const own = twins.find(c => c.name === q.name)!
        expect(q.options[q.answer]).toBe(own[q.fact])
        expect(new Set(q.options).size).toBe(q.options.length)
        expect(q.options.length).toBe(4)
      }
    }
  })
  it('passes at 3 of 5 (60%) and 7 of 10 (70%)', () => {
    const five = makeDrugQuiz(cards, 5, seededRng(2))
    const ten = makeDrugQuiz(cards, 10, seededRng(2))
    const answers = (quiz: typeof ten, right: number) => quiz.map((q, i) => (i < right ? q.answer : -1))
    expect([2, 3].map(n => scoreDrugQuiz(five, answers(five, n), 0.6).passed)).toEqual([false, true])
    expect([6, 7].map(n => scoreDrugQuiz(ten, answers(ten, n), 0.7).passed)).toEqual([false, true])
    expect(scoreDrugQuiz([], [], 0.6).passed).toBe(false)
  })
})

describe('language', () => {
  const day = (d: number) => `2026-12-${String(d).padStart(2, '0')}`
  it('3 days in a row open the bonus; a missed day only starts a new count', () => {
    expect(isBonusUnlocked([day(1), day(2)], day(2))).toBe(false)
    expect(isBonusUnlocked([day(1), day(2), day(3)], day(3))).toBe(true)
    expect(isBonusUnlocked([day(1), day(2), day(3)], day(4))).toBe(false) // not done today yet
    expect(languageStreak([day(1), day(2), day(3)], day(4))).toBe(3)
    expect(languageStreak([day(1), day(2), day(3), day(5)], day(5))).toBe(1)
    expect(languageStreak([day(1), day(1), day(1)], day(1))).toBe(1)
    expect(languageStreak([], day(1))).toBe(0)
  })
  it('counts Chinese weeks from the first one', () => {
    expect(studyWeek(null, '2026-12-14')).toBe(1)
    expect(['2026-12-14', '2026-12-21', '2027-01-25'].map(w => studyWeek('2026-12-14', w))).toEqual([1, 2, 7])
  })
})

describe('evidence', () => {
  const steps: EvidenceField = { kind: 'choice', options: [
    { label: 'นาที', field: { kind: 'number', label: '', unit: 'นาที', min: 30 } },
    { label: 'ก้าว', field: { kind: 'number', label: '', unit: 'ก้าว', min: 6000 } },
  ] }
  it('accepts either option of a choice, each with its own minimum', () => {
    expect(checkEvidence([steps], [{ option: 0, answer: { number: 30 } }])).toBeNull()
    expect(checkEvidence([steps], [{ option: 1, answer: { number: 30 } }])).toBe('number_low')
    expect(checkEvidence([steps], [{ option: 1, answer: { number: NaN } }])).toBe('number_missing')
    expect(checkEvidence([steps], [])).toBe('number_missing')
    expect(recordEvidence([steps], [{ option: 1, answer: { number: 6200 } }]).value).toBe('6200 ก้าว')
  })
  it('checks every field and names the first problem', () => {
    const fields: EvidenceField[] = [{ kind: 'honor', label: '' }, { kind: 'lines', label: '', count: 2 }, { kind: 'photo', label: '' }]
    expect(checkEvidence(fields, [])).toBe('honor_missing')
    expect(checkEvidence(fields, [{ honor: true }, { lines: ['ก', '  '] }])).toBe('lines_missing')
    expect(checkEvidence(fields, [{ honor: true }, { lines: ['ก', 'ข'] }])).toBe('photo_missing')
    expect(checkEvidence([{ kind: 'drugCard' }], [{ card: { ...card(1), group: ' ' } }])).toBe('card_incomplete')
  })
  it('knows links, with or without https', () => {
    for (const ok of ['https://a.co/x?y=1', 'www.example.com', 'example.co.th/บทความ']) expect(isLink(ok), ok).toBe(true)
    for (const bad of ['', 'อ่านแล้ว', 'http://', 'a b.com', 'javascript:alert(1)']) expect(isLink(bad), bad).toBe(false)
  })
})

describe('quest data', () => {
  it('gives every building the four sizes once, with unique ids', () => {
    expect(new Set(ALL_QUESTS.map(q => q.id)).size).toBe(ALL_QUESTS.length)
    for (const id of BUILDING_IDS) {
      expect(ALL_QUESTS.filter(q => q.area === id && !q.bonus).map(q => q.size), id).toEqual(['tiny', 'small', 'mid', 'big'])
    }
    expect(QUEST_DEFS.every(q => q.area === 'library')).toBe(true)
  })
})
