import { drugQuiz, type GameState } from '../../app/game'
import type { QuestDef } from '../../data/quests'
import { CARD_FACTS, scoreDrugQuiz, type CardFact, type DrugCardInput, type DrugQuestion } from '../../engine/drugQuiz'
import type { EvidenceField, FieldAnswer } from '../../engine/questEvidence'
import { h } from '../dom'
import { parsePage } from '../parse'
import { createPhotoField } from '../photoField'

export const FACT_NAMES: Record<CardFact, string> = {
  group: 'กลุ่มยา', indication: 'ข้อบ่งใช้', side_effect: 'ผลข้างเคียงสำคัญ',
}
const QUESTION: Record<CardFact, (name: string) => string> = {
  group: name => `${name} อยู่ในกลุ่มใด`,
  indication: name => `${name} ใช้กับอะไร`,
  side_effect: name => `ผลข้างเคียงสำคัญของ ${name} คืออะไร`,
}

export interface FieldView {
  element: HTMLElement
  read(): FieldAnswer
}

export interface FieldContext {
  state: GameState
  quest: QuestDef
  photos: Map<string, string>
  setBusy(busy: boolean): void
  setError(message: string): void
}

let nextId = 0

/** One form control per kind of evidence. Nothing here knows about buildings. */
export function createField(field: EvidenceField, ctx: FieldContext): FieldView {
  const id = `f-${nextId++}`
  switch (field.kind) {
    case 'honor': {
      const input = h('input', { class: 'sr-only', type: 'checkbox', id })
      return {
        element: h('label', { class: 'choice honor' }, input, h('span', {}, field.label)),
        read: () => ({ honor: input.checked }),
      }
    }
    case 'number': {
      const input = h('input', { id, type: 'text', inputmode: 'numeric', autocomplete: 'off', placeholder: `${field.min.toLocaleString('th-TH')} ขึ้นไป` })
      return {
        element: h('div', {}, h('label', { for: id }, field.label), input),
        read: () => ({ number: parsePage(input.value.replace(/[,\s]/g, '')) }),
      }
    }
    case 'lines': {
      const inputs = Array.from({ length: field.count }, (_, i) =>
        h('input', { type: 'text', maxlength: 200, 'aria-label': `${field.label} ข้อ ${i + 1}`, placeholder: `${i + 1}` }))
      return {
        element: h('div', { class: 'form' }, h('p', { class: 'label' }, field.label), ...inputs),
        read: () => ({ lines: inputs.map(i => i.value) }),
      }
    }
    case 'link': {
      const input = h('input', { id, type: 'url', inputmode: 'url', autocomplete: 'off', autocapitalize: 'off', placeholder: 'https://' })
      return { element: h('div', {}, h('label', { for: id }, field.label), input), read: () => ({ link: input.value }) }
    }
    case 'photo': {
      const photo = createPhotoField('ถ่ายรูป', field.label, ctx.setBusy, ctx.setError, ctx.photos)
      return {
        element: h('div', {}, h('p', { class: 'label' }, field.label), photo.element),
        read: () => ({ photo: photo.get() }),
      }
    }
    case 'drugCard': {
      const card = createCardInputs()
      return { element: card.element, read: () => ({ card: card.read() }) }
    }
    case 'drugQuiz': return quizField(field, ctx)
    case 'choice': {
      const views = field.options.map(o => createField(o.field, ctx))
      let option = 0
      const show = () => views.forEach((v, i) => { v.element.hidden = i !== option })
      show()
      return {
        element: h('div', { class: 'form' },
          segmented(id, field.options.map((o, i) => ({ id: String(i), label: o.label })), '0', value => {
            option = Number(value)
            show()
          }),
          ...views.map(v => v.element)),
        read: () => ({ option, answer: views[option]!.read() }),
      }
    }
  }
}

export function segmented(
  name: string, options: { id: string; label: string }[], current: string, onChange: (id: string) => void,
): HTMLElement {
  return h('div', { class: 'choice-row', role: 'radiogroup' }, ...options.map(o => h('label', { class: 'choice' },
    h('input', { class: 'sr-only', type: 'radio', name, value: o.id, checked: o.id === current, onchange: () => onChange(o.id) }),
    h('span', {}, o.label))))
}

export function createCardInputs(card?: DrugCardInput): { element: HTMLElement; read(): DrugCardInput } {
  const input = (key: keyof DrugCardInput) =>
    h('input', { id: `card-${key}`, type: 'text', maxlength: 160, autocomplete: 'off', value: card?.[key] })
  const inputs = { name: input('name'), group: input('group'), indication: input('indication'), side_effect: input('side_effect') }
  return {
    element: h('div', { class: 'form' },
      h('label', { for: 'card-name' }, 'ชื่อยา'), inputs.name,
      ...CARD_FACTS.flatMap(f => [h('label', { for: `card-${f}` }, FACT_NAMES[f]), inputs[f]]),
      h('p', { class: 'hint' }, 'เกมไม่ได้ตรวจข้อมูลยาให้ เช็กกับแหล่งอ้างอิงก่อนบันทึกนะครับ')),
    read: () => ({
      name: inputs.name.value, group: inputs.group.value,
      indication: inputs.indication.value, side_effect: inputs.side_effect.value,
    }),
  }
}

function quizField(field: Extract<EvidenceField, { kind: 'drugQuiz' }>, ctx: FieldContext): FieldView {
  const element = h('div', { class: 'form quiz' })
  let questions: DrugQuestion[] = []
  let answers: number[] = []

  const start = () => {
    questions = drugQuiz(ctx.state, ctx.quest, Math.random)
    answers = []
    ask()
  }
  const ask = () => {
    const q = questions[answers.length]
    if (!q) return finish()
    ctx.setBusy(true)
    element.replaceChildren(
      h('p', { class: 'hint' }, `ข้อ ${answers.length + 1} จาก ${questions.length}`),
      h('p', { class: 'praise' }, QUESTION[q.fact](q.name)),
      ...q.options.map((option, i) => h('button', {
        class: 'btn wide option', type: 'button', onclick: () => { answers.push(i); ask() },
      }, option)))
  }
  const finish = () => {
    const { score, total, passed } = scoreDrugQuiz(questions, answers, field.passRate)
    const wrong = questions.filter((q, i) => q.answer !== answers[i])
    ctx.setBusy(!passed)
    element.replaceChildren(...[
      h('p', { class: 'praise' }, passed ? `ผ่านแล้ว ${score}/${total}` : `ได้ ${score}/${total} ทบทวนข้อนี้อีกนิด`),
      ...wrong.map(q => h('p', { class: 'note' }, `${QUESTION[q.fact](q.name)} → ${q.options[q.answer]}`)),
      !passed && h('button', { class: 'btn wide', type: 'button', onclick: start }, 'ลองชุดใหม่'),
    ].filter(x => x !== false))
  }
  start()
  return { element, read: () => ({ quiz: { questions, answers } }) }
}
