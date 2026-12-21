import { ECONOMY } from '../config/economy'
import { bookBuilding, questDef, type SubmitResult } from '../app/game'
import { SUMMARY_LINES } from '../engine/evidence'
import type { BookRow, DailyPick } from '../storage/db'
import type { AppContext } from './context'
import { h, openSheet, progressBar } from './dom'
import { clearDraft, draftPhotos, keepDraft } from './drafts'
import { errorText } from './messages'
import { parsePage } from './parse'
import { createPhotoField } from './photoField'
import { getPraise, getQuestPraise } from './praise'

export const isFinished = (book: BookRow) => book.lastReadPage >= book.totalPages

export function openSubmitSheet(ctx: AppContext, pick: DailyPick): void {
  const def = questDef(pick.questId)
  const books = ctx.state.books.filter(b => !isFinished(b) && bookBuilding(b) === def.area)
  const sheet = openSheet(def.title)
  const lastBookId = ctx.state.quests.at(-1)?.book_id

  const select = h('select', { id: 'q-book' }, ...books.map(b => h('option', { value: b.id }, b.title)))
  select.value = (books.find(b => b.id === lastBookId) ?? books[0]!).id
  const selected = () => books.find(b => b.id === select.value)!
  const numeric = { type: 'text', inputmode: 'numeric', autocomplete: 'off' }
  const start = h('input', { id: 'q-start', ...numeric })
  const end = h('input', { id: 'q-end', ...numeric })
  const hint = h('p', { class: 'hint', 'aria-live': 'polite' })
  const error = h('p', { class: 'form-error', role: 'alert' })
  const send = h('button', { class: 'btn primary wide', type: 'submit' }, 'ส่งหลักฐาน')

  const updateHint = () => {
    const count = parsePage(end.value) - parsePage(start.value) + 1
    const book = selected()
    if (!(count > 0)) hint.textContent = `เล่มนี้อ่านถึงหน้า ${book.lastReadPage} จาก ${book.totalPages}`
    else if (count >= def.pagesRequired) hint.textContent = `อ่านไป ${count} หน้า ครบแล้ว`
    else hint.textContent = `อ่านไป ${count} หน้า อีก ${def.pagesRequired - count} หน้าก็ครบ`
  }
  const fillStart = () => {
    start.value = String(Math.max(1, selected().lastReadPage))
    updateHint()
  }
  select.addEventListener('change', fillStart)
  start.addEventListener('input', updateHint)
  end.addEventListener('input', updateHint)
  fillStart()

  const photo = def.evidenceType === 'photo' ? createPhotoField('ถ่ายรูปหน้าหนังสือ', 'รูปหน้าหนังสือที่ถ่าย',
    busy => { send.disabled = busy }, message => { error.textContent = message }, draftPhotos(pick.id)) : null

  // Summary
  // Phase 2 market quest: an idea to try, next to the pages
  const extra = def.fields?.find(f => f.kind === 'lines')
  const lineCount = def.summaryRequired ? SUMMARY_LINES : extra?.kind === 'lines' ? extra.count : 0
  const lines = lineCount > 0
    ? Array.from({ length: lineCount }, (_, i) =>
        h('input', { type: 'text', maxlength: 200, 'aria-label': `สรุปบรรทัดที่ ${i + 1}`, placeholder: `บรรทัดที่ ${i + 1}` }))
    : []

  const submit = async (event: Event) => {
    event.preventDefault()
    if (send.disabled) return
    send.disabled = true
    error.textContent = ''
    let result: SubmitResult
    try {
      result = await ctx.game.submitQuest({
        pickId: pick.id,
        questId: def.id,
        bookId: select.value,
        startPage: parsePage(start.value),
        endPage: parsePage(end.value),
        photo: photo?.get() ?? null,
        summary: lines.map(l => l.value),
        answers: extra && [{ lines: lines.map(l => l.value) }],
      }, new Date())
    } catch (e) {
      error.textContent = errorText(e)
      send.disabled = false
      return
    }
    clearDraft(pick.id)
    sheet.close()
    showSuccess(ctx, result)
    await ctx.refresh()
  }

  const form = h('form', { class: 'form', novalidate: true, onsubmit: submit },
    h('label', { for: 'q-book' }, 'หนังสือ'), select,
    h('div', { class: 'two-col' },
      h('div', {}, h('label', { for: 'q-start' }, 'จากหน้า'), start),
      h('div', {}, h('label', { for: 'q-end' }, 'ถึงหน้า'), end)),
    hint,
    photo?.element,
    lines.length > 0 && h('p', { class: 'label' }, extra?.kind === 'lines' ? extra.label : 'สรุป 3 บรรทัด'),
    ...lines,
    error, send,
  )
  keepDraft(form, pick.id, ctx.state.picks)
  sheet.body.append(form)
  end.focus()
}

export function showSuccess(ctx: AppContext, result: SubmitResult): void {
  const { reward, bookBefore, bookAfter, pagesRead, weeklyGoalReached } = result
  const sheet = openSheet('ส่งสำเร็จ')
  const bar = progressBar(reward.capUsedBefore, ECONOMY.dailyCoinCap, 'เหรียญเควสต์วันนี้')
  sheet.body.append(h('div', { class: 'success' },
    ctx.cheer?.(),
    h('p', { class: 'coin-float' }, reward.coins > 0 ? `+${reward.coins} 🪙` : 'ทำได้แล้ว!'),
    h('p', { class: 'praise' }, bookBefore && bookAfter
      ? getPraise({
          title: bookAfter.title,
          totalPages: bookAfter.totalPages,
          pageBefore: bookBefore.lastReadPage,
          pageAfter: bookAfter.lastReadPage,
          pagesRead,
        })
      : getQuestPraise(result.quest, ctx.state.quests)),
    h('p', { class: 'exp' }, `EXP +${reward.exp}`),
    h('div', { class: 'cap' },
      h('div', { class: 'row' },
        h('span', {}, 'เหรียญเควสต์วันนี้'),
        h('strong', {}, `${reward.capUsedAfter}/${ECONOMY.dailyCoinCap}`)),
      bar),
    reward.capExceeded && h('p', { class: 'note' },
      'เหรียญวันนี้เต็มแล้ว แต่ยังได้ EXP เต็มและนับวันอ่านเหมือนเดิม พักได้สบายใจเลยครับ'),
    weeklyGoalReached && h('p', { class: 'note' },
      `ถึงเป้าสัปดาห์แล้ว! ได้อีก ${ECONOMY.weeklyRewardCoins} เหรียญ กับกล่องรางวัล 1 กล่อง`),
    weeklyGoalReached
      ? h('button', { class: 'btn primary wide', type: 'button', onclick: () => { sheet.close(); ctx.go('week') } }, 'ไปเปิดกล่อง')
      : h('button', { class: 'btn primary wide', type: 'button', onclick: () => sheet.close() }, 'เยี่ยมเลย'),
  ))
  // Moves after the first paint so the change is visible.
  const fill = bar.firstElementChild as HTMLElement
  setTimeout(() => { fill.style.width = `${(reward.capUsedAfter / ECONOMY.dailyCoinCap) * 100}%` }, 350)
}
