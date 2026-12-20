import { LIBRARY_QUIZ } from '../data/quizQuestions'
import { quizPassScore } from '../engine/quiz'
import type { AppContext } from './context'
import { h, openSheet, toast } from './dom'
import { errorText } from './messages'

/** Self-assessed quiz. Closing it before the last answer does not use up this week's try. */
export function openQuizSheet(ctx: AppContext): void {
  const { state } = ctx
  const books = state.books.filter(b => b.lastReadPage > 0)
  if (books.length === 0) return toast('อ่านหนังสือสักเล่มก่อนนะครับ')

  const total = LIBRARY_QUIZ.length
  const sheet = openSheet('แบบฝึกห้องสมุด')
  const answers: boolean[] = []
  const lastBookId = state.quests.at(-1)?.book_id
  let bookId = (books.find(b => b.id === lastBookId) ?? books[0]!).id

  const intro = () => {
    const select = h('select', { id: 'quiz-book' }, ...books.map(b => h('option', { value: b.id }, b.title)))
    select.value = bookId
    sheet.body.replaceChildren(h('div', { class: 'form' },
      h('p', {}, `ถามตัวเอง ${total} ข้อเกี่ยวกับหนังสือที่อ่าน ตอบในใจหรือพูดออกมา แล้วบอกตรงๆ ว่าตอบได้ไหม ตอบได้ ${quizPassScore(total, state.settings.libraryDifficulty)} ข้อขึ้นไปถือว่าผ่าน`),
      h('p', { class: 'hint' }, 'ถ้ายังไม่ผ่าน สัปดาห์หน้าลองใหม่ได้ ไม่เสียเหรียญ'),
      h('label', { for: 'quiz-book' }, 'หนังสือ'), select,
      h('button', { class: 'btn primary wide', type: 'button', onclick: () => { bookId = select.value; question() } }, 'เริ่ม')))
  }

  const question = () => {
    const notes = state.quests.filter(q => q.book_id === bookId && q.summary?.length)
    const answer = (known: boolean) => () => {
      answers.push(known)
      if (answers.length < total) question()
      else void finish()
    }
    sheet.body.replaceChildren(h('div', { class: 'form quiz' },
      h('p', { class: 'hint' }, `ข้อ ${answers.length + 1} จาก ${total}`),
      h('p', { class: 'praise' }, LIBRARY_QUIZ[answers.length]!),
      notes.length > 0 && h('details', { class: 'notes' },
        h('summary', {}, 'เปิดดูบันทึกสรุปของฉัน'),
        ...notes.map(q => h('div', {},
          h('strong', {}, q.evidence_value),
          ...q.summary!.map(line => h('p', {}, line))))),
      h('div', { class: 'two-col' },
        h('button', { class: 'btn wide', type: 'button', onclick: answer(false) }, 'ยังไม่แม่น'),
        h('button', { class: 'btn primary wide', type: 'button', onclick: answer(true) }, 'ตอบได้'))))
  }

  const finish = async () => {
    try {
      const result = await ctx.game.submitQuiz(bookId, answers, new Date())
      sheet.body.replaceChildren(h('div', { class: 'success' },
        h('p', { class: 'coin-float' }, `${result.score}/${result.total}`),
        h('p', { class: 'praise' }, result.passed
          ? 'ผ่านแล้ว! พร้อมอัปเกรดเป็นเลเวล 3'
          : 'ขอบคุณที่ตอบตรงๆ ลองเปิดทบทวนอีกนิด แล้วสัปดาห์หน้ามาใหม่นะครับ'),
        h('button', { class: 'btn primary wide', type: 'button', onclick: () => sheet.close() }, 'ตกลง')))
      await ctx.refresh()
    } catch (e) {
      sheet.close()
      toast(errorText(e))
    }
  }

  intro()
}
