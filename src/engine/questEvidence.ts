import { isCardComplete, scoreDrugQuiz, type DrugCardInput, type DrugQuestion } from './drugQuiz'

/** One thing a quest asks for. Quests list these in src/data/quests.ts. */
export type EvidenceField =
  | { kind: 'honor'; label: string }
  | { kind: 'number'; label: string; unit: string; min: number }
  | { kind: 'lines'; label: string; count: number }
  | { kind: 'link'; label: string }
  | { kind: 'photo'; label: string }
  | { kind: 'drugCard' }
  | { kind: 'drugQuiz'; questions: number; passRate: number }
  | { kind: 'choice'; options: { label: string; field: EvidenceField }[] }

export interface FieldAnswer {
  honor?: boolean
  number?: number
  lines?: string[]
  link?: string
  photo?: string | null
  card?: DrugCardInput
  quiz?: { questions: DrugQuestion[]; answers: number[] }
  /** For `choice`: which option was used, and its answer */
  option?: number
  answer?: FieldAnswer
}

export type EvidenceFailReason =
  | 'honor_missing' | 'number_missing' | 'number_low' | 'lines_missing' | 'link_invalid'
  | 'photo_missing' | 'card_incomplete' | 'drug_quiz_failed'

const filled = (lines: readonly string[] = []) => lines.map(l => l.trim()).filter(Boolean)

/** Accepts links without https:// because phones often leave it out when copying. */
export function isLink(text: string): boolean {
  return /^(https?:\/\/)?[^\s/.]+(\.[^\s/.]+)+(\/\S*)?$/i.test(text.trim())
}

/** First problem found, or null when the evidence is complete. Length and quality are never judged. */
export function checkEvidence(fields: readonly EvidenceField[], answers: readonly FieldAnswer[]): EvidenceFailReason | null {
  for (const [i, field] of fields.entries()) {
    const problem = checkField(field, answers[i] ?? {})
    if (problem) return problem
  }
  return null
}

function checkField(field: EvidenceField, a: FieldAnswer): EvidenceFailReason | null {
  switch (field.kind) {
    case 'honor': return a.honor ? null : 'honor_missing'
    case 'number':
      if (a.number === undefined || !Number.isFinite(a.number)) return 'number_missing'
      return a.number >= field.min ? null : 'number_low'
    case 'lines': return filled(a.lines).length >= field.count ? null : 'lines_missing'
    case 'link': return isLink(a.link ?? '') ? null : 'link_invalid'
    case 'photo': return a.photo ? null : 'photo_missing'
    case 'drugCard': return a.card && isCardComplete(a.card) ? null : 'card_incomplete'
    case 'drugQuiz':
      return a.quiz && scoreDrugQuiz(a.quiz.questions, a.quiz.answers, field.passRate).passed ? null : 'drug_quiz_failed'
    case 'choice': {
      const option = field.options[a.option ?? 0]
      return option ? checkField(option.field, a.answer ?? {}) : 'number_missing'
    }
  }
}

export interface EvidenceRecord {
  /** Short text for the quest row */
  value: string
  lines: string[]
  photo: string | null
  card: DrugCardInput | null
}

/** Turns checked answers into what is saved. */
export function recordEvidence(fields: readonly EvidenceField[], answers: readonly FieldAnswer[]): EvidenceRecord {
  const record: EvidenceRecord = { value: '', lines: [], photo: null, card: null }
  const values: string[] = []
  const add = (field: EvidenceField, a: FieldAnswer): void => {
    switch (field.kind) {
      case 'honor': values.push('ทำแล้ว'); break
      case 'number': values.push(`${a.number} ${field.unit}`); break
      case 'lines':
        record.lines.push(...filled(a.lines))
        values.push(`จด ${filled(a.lines).length} บรรทัด`)
        break
      case 'link': values.push(a.link!.trim()); break
      case 'photo': record.photo = a.photo!; values.push('มีรูป'); break
      case 'drugCard': record.card = a.card!; values.push(`การ์ด ${a.card!.name.trim()}`); break
      case 'drugQuiz': {
        const { score, total } = scoreDrugQuiz(a.quiz!.questions, a.quiz!.answers, field.passRate)
        values.push(`ควิซ ${score}/${total}`)
        break
      }
      case 'choice': add(field.options[a.option ?? 0]!.field, a.answer!)
    }
  }
  fields.forEach((field, i) => add(field, answers[i]!))
  record.value = values.join(' · ')
  return record
}
